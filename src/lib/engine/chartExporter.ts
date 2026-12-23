import type { ChartProject } from '../types/schema';
import { slugifyFilename } from './jsonExport';
import { isTauriRuntime, tauriInvoke } from './storageAdapter';

const SVG_CSS_VAR_FALLBACKS: Record<string, string> = {
  '--fretboard-dot': '#18181b',
  '--fretboard-dot-text': '#ffffff',
  '--fretboard-fret': '#d4d4d8',
  '--fretboard-string': '#71717a',
  '--fretboard-nut': '#18181b',
  '--text-muted': '#71717a',
  '--text-secondary': '#52525b',
  '--font-sans': 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
};

/**
 * Resolve CSS variables in serialized SVG markup so standalone Image/Canvas
 * rendering preserves exact colors and zero top-fret clipping.
 */
function serializeSvgWithResolvedTokens(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  let markup = new XMLSerializer().serializeToString(clone);

  // Use print-safe crisp light palette for exported PNG charts
  for (const [token, resolved] of Object.entries(SVG_CSS_VAR_FALLBACKS)) {
    markup = markup.replaceAll(`var(${token})`, resolved);
  }

  if (!markup.includes('xmlns="http://www.w3.org/2000/svg"')) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return markup;
}

function loadSvgImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

/**
 * Renders the active chart to a 2x high-DPI PNG via offscreen <canvas>
 * using the anti-clipped SVG viewBox diagrams directly from the workspace.
 */
export async function exportChartToPng(
  project: ChartProject,
  workspaceRoot: HTMLElement
): Promise<void> {
  const svgNodes = Array.from(
    workspaceRoot.querySelectorAll<SVGSVGElement>('.chord-card svg')
  );

  const cols = Math.max(2, Math.min(4, project.settings.gridColumns));
  const pagePad = 48;
  const headerH = 92;
  const sectionTitleH = 38;
  const cardW = 230;
  const cardH = 290;
  const gap = 20;

  let totalBodyH = 0;
  for (const sec of project.sections) {
    const rows = Math.max(1, Math.ceil(sec.chords.length / cols));
    totalBodyH += sectionTitleH + rows * cardH + Math.max(0, rows - 1) * gap + 28;
  }

  const width = pagePad * 2 + cols * cardW + (cols - 1) * gap;
  const height = pagePad * 2 + headerH + Math.max(200, totalBodyH);
  const scale = 2; // 2x high-DPI raster export

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(scale, scale);

  // Crisp paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = '#18181b';
  ctx.font = '700 26px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(project.meta.title, pagePad, pagePad + 28);

  ctx.fillStyle = '#52525b';
  ctx.font = '500 14px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  const metaLine = `${project.meta.artist}  ·  Key: ${project.meta.key}  ·  ${project.meta.timeSignature}  ·  ${project.meta.bpm} BPM  ·  Tuning: ${project.settings.tuning.map((s) => s.replace(/\d+$/, '')).join(' ')}`;
  ctx.fillText(metaLine, pagePad, pagePad + 54);

  ctx.strokeStyle = '#e4e4e7';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pagePad, pagePad + 72);
  ctx.lineTo(width - pagePad, pagePad + 72);
  ctx.stroke();

  let cursorY = pagePad + headerH;
  let svgIdx = 0;

  for (const sec of project.sections) {
    ctx.fillStyle = '#3f3f46';
    ctx.font = '600 15px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(sec.label, pagePad, cursorY + 20);
    cursorY += sectionTitleH;

    for (let i = 0; i < sec.chords.length; i++) {
      const chord = sec.chords[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = pagePad + col * (cardW + gap);
      const y = cursorY + row * (cardH + gap);

      // Card border
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#d4d4d8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 10);
      ctx.fill();
      ctx.stroke();

      // Chord symbol
      ctx.fillStyle = '#18181b';
      ctx.font = '700 22px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(chord.symbol, x + 16, y + 34);

      if (chord.romanNumeral) {
        ctx.fillStyle = '#71717a';
        ctx.font = '500 12px ui-monospace, monospace';
        ctx.fillText(chord.romanNumeral, x + cardW - 46, y + 32);
      }

      const svgEl = svgNodes[svgIdx++];
      if (svgEl) {
        const vb = svgEl.getAttribute('viewBox')?.split(/\s+/).map(Number);
        const aspect = vb && vb.length === 4 && vb[3] > 0 ? vb[2] / vb[3] : 0.78;
        const drawH = 204;
        const drawW = Math.min(cardW - 24, drawH * aspect);
        const drawX = x + (cardW - drawW) / 2;
        const drawY = y + 48;

        try {
          const markup = serializeSvgWithResolvedTokens(svgEl);
          const img = await loadSvgImage(markup);
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
        } catch {
          // Graceful fallback if SVG image fails to decode
        }
      }

      const fretSummary = chord.voicing.frets
        .map((f) => {
          if (f < 0) return 'x';
          if (f === 0) return '0';
          const base = chord.voicing.baseFret > 1 ? chord.voicing.baseFret - 1 : 0;
          return String(f + base);
        })
        .join(' ');

      ctx.fillStyle = '#71717a';
      ctx.font = '500 12px ui-monospace, monospace';
      ctx.fillText(fretSummary, x + 16, y + cardH - 16);
    }

    const rows = Math.max(1, Math.ceil(sec.chords.length / cols));
    cursorY += rows * cardH + Math.max(0, rows - 1) * gap + 28;
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) return;

  const filename = `${slugifyFilename(project.meta.title)}.png`;
  if (isTauriRuntime()) {
    const buffer = await blob.arrayBuffer();
    const pngBytes = Array.from(new Uint8Array(buffer));
    await tauriInvoke<boolean>('export_png_dialog', {
      defaultFilename: filename,
      pngBytes
    });
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerPrintPdf(): void {
  if (typeof window !== 'undefined') {
    window.print();
  }
}

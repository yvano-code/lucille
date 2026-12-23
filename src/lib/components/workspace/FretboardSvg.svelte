<script lang="ts">
  import { FretLabelPosition, SVGuitarChord, type Barre, type Finger } from 'svguitar';
  import type { ChordVoicing } from '../../types/schema';

  interface Props {
    symbol: string;
    voicing: ChordVoicing;
    tuning?: string[];
  }

  let {
    symbol,
    voicing,
    tuning = ['E', 'A', 'D', 'G', 'B', 'e']
  }: Props = $props();

  let containerEl: HTMLDivElement | undefined = $state();

  const TOP_PADDING_UNITS = 28;
  const BOTTOM_PADDING_UNITS = 8;

  const accessibleLabel = $derived.by(() => {
    const fretText = voicing.frets
      .map((f) => (f < 0 ? 'x' : f === 0 ? 'open' : `${f}`))
      .join(' ');
    const posText = voicing.baseFret > 1 ? ` starting at fret ${voicing.baseFret}` : '';
    return `${symbol} guitar chord diagram${posText}, frets ${fretText}`;
  });

  function formatTuningLabels(rawTuning: string[]): string[] {
    return rawTuning.map((note) => note.replace(/\d+$/, ''));
  }

  function buildSvguitarData(v: ChordVoicing): { fingers: Finger[]; barres: Barre[] } {
    const barres: Barre[] = [];
    const barreFrets = new Set(v.barres ?? []);

    for (const barreFret of barreFrets) {
      const matchingStrings: number[] = [];
      v.frets.forEach((f, idx) => {
        if (f === barreFret) {
          matchingStrings.push(6 - idx);
        }
      });
      if (matchingStrings.length >= 2) {
        const fromString = Math.max(...matchingStrings);
        const toString = Math.min(...matchingStrings);
        barres.push({
          fromString,
          toString,
          fret: barreFret
        });
      }
    }

    const fingers: Finger[] = [];
    v.frets.forEach((fret, idx) => {
      const stringNum = 6 - idx;
      if (fret < 0) {
        fingers.push([stringNum, 'x']);
      } else if (fret === 0) {
        fingers.push([stringNum, 0]);
      } else {
        const isCoveredByBarre = barres.some(
          (b) => b.fret === fret && stringNum <= b.fromString && stringNum >= b.toString
        );
        if (!isCoveredByBarre) {
          const fingerNum = v.fingers[idx];
          if (fingerNum && fingerNum > 0) {
            fingers.push([stringNum, fret, String(fingerNum)]);
          } else {
            fingers.push([stringNum, fret]);
          }
        }
      }
    });

    return { fingers, barres };
  }

  $effect(() => {
    if (!containerEl) return;

    containerEl.innerHTML = '';
    const { fingers, barres } = buildSvguitarData(voicing);
    const maxRelFret = Math.max(4, ...voicing.frets.filter((f) => f > 0));
    const fretCount = Math.min(5, Math.max(4, maxRelFret));

    const diagram = new SVGuitarChord(containerEl);
    diagram
      .configure({
        strings: 6,
        frets: fretCount,
        position: Math.max(1, voicing.baseFret || 1),
        tuning: formatTuningLabels(tuning),
        fretLabelPosition: FretLabelPosition.RIGHT,
        fretLabelFontSize: 28,
        tuningsFontSize: 24,
        fingerSize: 0.66,
        fingerTextSize: 22,
        fingerColor: 'var(--fretboard-dot)',
        fingerTextColor: 'var(--fretboard-dot-text)',
        barreChordRadius: 0.45,
        fretColor: 'var(--fretboard-fret)',
        stringColor: 'var(--fretboard-string)',
        tuningsColor: 'var(--text-muted)',
        fretLabelColor: 'var(--text-secondary)',
        color: 'var(--fretboard-nut)',
        backgroundColor: 'transparent',
        nutWidth: 10,
        strokeWidth: 2.2,
        emptyStringIndicatorSize: 0.56,
        fixedDiagramPosition: false,
        sidePadding: 0.2,
        fontFamily: 'var(--font-sans)',
        svgTitle: accessibleLabel
      })
      .chord({
        fingers,
        barres,
        position: Math.max(1, voicing.baseFret || 1)
      })
      .draw();

    // Anti-clipping ViewBox guardrail (TRD Section 3.2.E):
    // Expand viewBox upward by TOP_PADDING_UNITS so open (O) / muted (X) markers
    // and thick nut strokes never clip in DOM, Canvas PNG export, or Print/PDF.
    const svg = containerEl.querySelector('svg');
    if (svg) {
      const rawViewBox = svg.getAttribute('viewBox');
      if (rawViewBox) {
        const parts = rawViewBox.trim().split(/\s+/).map(Number);
        if (parts.length === 4 && parts.every((n) => !Number.isNaN(n))) {
          const [vx, vy, vw, vh] = parts;
          svg.setAttribute(
            'viewBox',
            `${vx} ${vy - TOP_PADDING_UNITS} ${vw} ${vh + TOP_PADDING_UNITS + BOTTOM_PADDING_UNITS}`
          );
        }
      }
      svg.setAttribute('width', '100%');
      svg.removeAttribute('height');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', accessibleLabel);
    }
  });
</script>

<div class="fretboard-wrapper">
  <div bind:this={containerEl} class="fretboard-host"></div>
</div>

<style>
  .fretboard-wrapper {
    inline-size: 100%;
    padding-block-start: var(--space-1);
  }

  .fretboard-host {
    inline-size: 100%;
    max-inline-size: 190px;
    margin-inline: auto;
  }

  .fretboard-host :global(svg) {
    display: block;
    inline-size: 100%;
    block-size: auto;
    overflow: visible;
  }
</style>

import { Chord } from 'tonal';
import { isTauriRuntime, tauriInvoke } from './storageAdapter';

export interface ParsedChordToken {
  symbol: string;
  barIndex: number;
  beatSpan: number;
  lyric?: string;
}

export interface ParsedSection {
  label: string;
  chords: ParsedChordToken[];
}

export interface ParsedTranscriptResult {
  sections: ParsedSection[];
  totalChords: number;
  warnings: string[];
}

const NON_CHORD_WORDS = new Set([
  'a',
  'am',
  'an',
  'and',
  'as',
  'at',
  'be',
  'by',
  'do',
  'for',
  'from',
  'go',
  'he',
  'i',
  'in',
  'is',
  'it',
  'me',
  'my',
  'no',
  'of',
  'on',
  'or',
  'so',
  'to',
  'up',
  'we'
]);

/**
 * Normalize common chord notation aliases (Δ7, ø7, -7, min7, etc.)
 * into canonical symbols understood by tonal and @tombatossals/chords-db.
 */
export function normalizeChordSymbol(raw: string): string {
  let s = raw.trim();
  // Strip trailing barlines or punctuation
  s = s.replace(/[,;|]+$/g, '').replace(/^[,;|]+/g, '').trim();
  if (!s) return '';

  // Must start with uppercase A-G (prevents English words like "am" or "a" from matching)
  if (!/^[A-G]/.test(s)) return '';

  // Replace unicode accidentals and chord shorthand
  s = s
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/Δ7?/g, 'maj7')
    .replace(/ø7?/g, 'm7b5')
    .replace(/°7/g, 'dim7')
    .replace(/°/g, 'dim')
    .replace(/^([A-G][#b]?)-/, '$1m')
    .replace(/^([A-G][#b]?)min/, '$1m')
    .replace(/^([A-G][#b]?)M7/, '$1maj7')
    .replace(/^([A-G][#b]?)Maj7/, '$1maj7');

  return s;
}

export function isValidChordToken(raw: string): { valid: boolean; symbol: string } {
  if (!raw || NON_CHORD_WORDS.has(raw)) {
    return { valid: false, symbol: '' };
  }
  const normalized = normalizeChordSymbol(raw);
  if (!normalized) return { valid: false, symbol: '' };

  // Handle slash chords like D/F# or Cm7/Bb
  const [mainPart, bassPart] = normalized.split('/');
  if (bassPart && !/^[A-G][#b]?$/.test(bassPart)) {
    return { valid: false, symbol: '' };
  }

  const parsed = Chord.get(mainPart);
  if (parsed.empty || !parsed.tonic) {
    return { valid: false, symbol: '' };
  }

  return { valid: true, symbol: normalized };
}

function parseSectionHeader(line: string): string | null {
  const bracketMatch = line.match(/^\[([^\]]+)\]$/);
  if (bracketMatch) {
    return bracketMatch[1].trim();
  }
  const colonMatch = line.match(
    /^(Intro|Verse|Chorus|Bridge|Pre-Chorus|Outro|Solo|Turnaround|A Section|B Section|C Section|Tag|Coda|Head)(?:\s*\d*):$/i
  );
  if (colonMatch) {
    return line.replace(/:$/, '').trim();
  }
  return null;
}

/**
 * Deterministic offline transcript parser (TRD Section 3.2.B & 3.7.2).
 * Extracts section headers, bar-delimited or whitespace-delimited chords,
 * `%` bar repeats, and optional lyric lines below chord lines.
 */
export function parseChordTranscript(rawText: string): ParsedTranscriptResult {
  const lines = rawText.split(/\r?\n/);
  const sections: ParsedSection[] = [];
  const warnings: string[] = [];

  let currentSection: ParsedSection = { label: 'Progression', chords: [] };
  let lastChordSymbol: string | null = null;
  let barCounter = 0;

  const ensureSectionActive = () => {
    if (!sections.includes(currentSection)) {
      sections.push(currentSection);
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    const header = parseSectionHeader(trimmed);
    if (header) {
      if (currentSection.chords.length > 0) {
        currentSection = { label: header, chords: [] };
      } else {
        currentSection.label = header;
      }
      continue;
    }

    // Split by barlines first or whitespace/em-dash separators
    const hasBarlines = trimmed.includes('|');
    const rawTokens = trimmed
      .replace(/\|+/g, ' | ')
      .replace(/[–—]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 0 && t !== '||');

    const chordTokensOnLine: string[] = [];
    let nonBarTokens = 0;
    let runningLastChord = lastChordSymbol;

    for (const token of rawTokens) {
      if (token === '|') continue;
      nonBarTokens++;
      if (token === '%' && runningLastChord) {
        chordTokensOnLine.push(runningLastChord);
        continue;
      }
      const check = isValidChordToken(token);
      if (check.valid) {
        chordTokensOnLine.push(check.symbol);
        runningLastChord = check.symbol;
      }
    }

    const chordRatio = nonBarTokens > 0 ? chordTokensOnLine.length / nonBarTokens : 0;
    const isChordLine =
      chordTokensOnLine.length > 0 &&
      (hasBarlines || chordRatio >= 0.6 || (nonBarTokens === 1 && chordTokensOnLine.length === 1));

    if (isChordLine) {
      ensureSectionActive();
      const firstChordIdxOnLine = currentSection.chords.length;

      for (const symbol of chordTokensOnLine) {
        currentSection.chords.push({
          symbol,
          barIndex: barCounter++,
          beatSpan: 4
        });
        lastChordSymbol = symbol;
      }

      // Peek at next line: if it's a non-empty lyric line (not a header and not a chord line), attach it
      const nextLine = lines[i + 1]?.trim();
      if (nextLine && !parseSectionHeader(nextLine)) {
        const nextTokens = nextLine.split(/\s+/).filter(Boolean);
        const nextValidCount = nextTokens.filter((t) => isValidChordToken(t).valid).length;
        const nextIsChordLine =
          nextLine.includes('|') || (nextTokens.length > 0 && nextValidCount / nextTokens.length >= 0.6);
        if (!nextIsChordLine && currentSection.chords[firstChordIdxOnLine]) {
          currentSection.chords[firstChordIdxOnLine].lyric = nextLine;
          i++;
        }
      }
    } else if (currentSection.chords.length > 0) {
      // Attach orphaned lyric/note line to the last chord if it doesn't already have one
      const last = currentSection.chords[currentSection.chords.length - 1];
      if (last && !last.lyric) {
        last.lyric = trimmed;
      }
    }
  }

  const totalChords = sections.reduce((sum, s) => sum + s.chords.length, 0);
  if (totalChords === 0 && rawText.trim().length > 0) {
    warnings.push('No valid chord symbols detected. Try separating chords like "| Cm7 | F7 | Bbmaj7 |".');
  }

  return {
    sections: sections.filter((s) => s.chords.length > 0),
    totalChords,
    warnings
  };
}

export interface OllamaCleanupOptions {
  model?: string;
  endpoint?: string;
  timeoutMs?: number;
}

export interface OllamaCleanupResult {
  usedOllama: boolean;
  cleanedText: string;
  parsed: ParsedTranscriptResult;
  error?: string;
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Optional local Ollama bridge (TRD Section 3.2.B & 3.5).
 * Strictly restricted to loopback unless explicitly overridden; always re-validates
 * output through the deterministic parser and falls back silently if unreachable.
 */
export async function parseWithOptionalOllama(
  rawText: string,
  useOllama: boolean,
  options?: OllamaCleanupOptions
): Promise<OllamaCleanupResult> {
  if (!useOllama || !rawText.trim()) {
    return {
      usedOllama: false,
      cleanedText: rawText,
      parsed: parseChordTranscript(rawText)
    };
  }

  const endpoint = options?.endpoint ?? 'http://127.0.0.1:11434/api/generate';
  try {
    const url = new URL(endpoint);
    if (!LOOPBACK_HOSTS.has(url.hostname)) {
      throw new Error('Ollama endpoint must remain on loopback (localhost / 127.0.0.1)');
    }
  } catch (err) {
    return {
      usedOllama: false,
      cleanedText: rawText,
      parsed: parseChordTranscript(rawText),
      error: err instanceof Error ? err.message : 'Invalid Ollama URL'
    };
  }

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), options?.timeoutMs ?? 15000);

  try {
    let rawResponseJson = '';

    if (isTauriRuntime()) {
      const url = new URL(endpoint);
      const port = url.port ? Number(url.port) : 11434;
      rawResponseJson = await tauriInvoke<string>('clean_transcript_ollama', {
        rawText,
        model: options?.model ?? 'llama3.2',
        port
      });
    } else {
      const prompt = [
        'Clean this raw guitar chord transcript into structured sections and barlines.',
        'Return JSON with shape {"sections":[{"label":"A Section","lines":["| Cm7 | F7 | Bbmaj7 |"]}]} only.',
        'Do not invent chords; fix obvious typos in chord symbols and preserve lyrics if present.',
        '',
        rawText
      ].join('\n');

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: options?.model ?? 'llama3.2',
          prompt,
          format: 'json',
          stream: false
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama returned HTTP ${response.status}`);
      }

      const data = (await response.json()) as { response?: string };
      rawResponseJson = data.response ?? '{}';
    }

    const payload = JSON.parse(rawResponseJson) as {
      sections?: { label?: string; lines?: string[] }[];
    };

    if (!Array.isArray(payload.sections) || payload.sections.length === 0) {
      throw new Error('Ollama JSON did not contain valid sections');
    }

    const reconstructed = payload.sections
      .map((sec) => `[${sec.label || 'Section'}]\n${(sec.lines ?? []).join('\n')}`)
      .join('\n\n');

    const parsed = parseChordTranscript(reconstructed);
    if (parsed.totalChords === 0) {
      throw new Error('No valid chords remained after deterministic validation');
    }

    return {
      usedOllama: true,
      cleanedText: reconstructed,
      parsed
    };
  } catch (err) {
    return {
      usedOllama: false,
      cleanedText: rawText,
      parsed: parseChordTranscript(rawText),
      error: err instanceof Error ? err.message : 'Ollama unreachable; used offline parser'
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}

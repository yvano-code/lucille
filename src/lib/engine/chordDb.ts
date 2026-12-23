import guitarDbRaw from '@tombatossals/chords-db/lib/guitar.json';
import { Chord } from 'tonal';
import type { ChordVoicing, TuningPreset, TuningPresetId } from '../types/schema';

interface ChordsDbPosition {
  frets: number[];
  fingers: number[];
  baseFret: number;
  barres: number[];
  capo?: boolean;
  midi?: number[];
}

interface ChordsDbEntry {
  key: string;
  suffix: string;
  positions: ChordsDbPosition[];
}

interface GuitarDbShape {
  keys: string[];
  suffixes: string[];
  chords: Record<string, ChordsDbEntry[]>;
}

const guitarDb = guitarDbRaw as unknown as GuitarDbShape;

export const TUNING_PRESETS: TuningPreset[] = [
  { id: 'standard', label: 'Standard (E A D G B E)', shortLabel: 'Std E', strings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  { id: 'eb_standard', label: 'E-flat / Half-Step Down', shortLabel: 'Eb Std', strings: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'] },
  { id: 'drop_d', label: 'Drop D (D A D G B E)', shortLabel: 'Drop D', strings: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  { id: 'dadgad', label: 'DADGAD (D A D G A D)', shortLabel: 'DADGAD', strings: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] },
  { id: 'open_g', label: 'Open G (D G D G B D)', shortLabel: 'Open G', strings: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'] },
  { id: 'open_d', label: 'Open D (D A D F# A D)', shortLabel: 'Open D', strings: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'] }
];

export function getTuningPreset(id: TuningPresetId): TuningPreset {
  return TUNING_PRESETS.find((t) => t.id === id) ?? TUNING_PRESETS[0];
}

const ROOT_KEY_MAP: Record<string, string> = {
  C: 'C',
  'B#': 'C',
  'C#': 'Csharp',
  Db: 'Csharp',
  D: 'D',
  'D#': 'Eb',
  Eb: 'Eb',
  E: 'E',
  Fb: 'E',
  F: 'F',
  'E#': 'F',
  'F#': 'Fsharp',
  Gb: 'Fsharp',
  G: 'G',
  'G#': 'Ab',
  Ab: 'Ab',
  A: 'A',
  'A#': 'Bb',
  Bb: 'Bb',
  B: 'B',
  Cb: 'B'
};

const SUFFIX_ALIASES: Record<string, string> = {
  '': 'major',
  maj: 'major',
  M: 'major',
  '^': 'major',
  m: 'minor',
  min: 'minor',
  '-': 'minor',
  '7': '7',
  dom: '7',
  m7: 'm7',
  min7: 'm7',
  '-7': 'm7',
  maj7: 'maj7',
  M7: 'maj7',
  'Δ': 'maj7',
  'Δ7': 'maj7',
  '^7': 'maj7',
  m7b5: 'm7b5',
  'ø': 'm7b5',
  'ø7': 'm7b5',
  '-7b5': 'm7b5',
  dim: 'dim',
  dim7: 'dim7',
  o7: 'dim7',
  m6: 'm6',
  '-6': 'm6',
  '6': '6',
  '69': '69',
  m69: 'm69',
  '9': '9',
  m9: 'm9',
  maj9: 'maj9',
  '11': '11',
  m11: 'm11',
  '13': '13',
  '7b9': '7b9',
  '7#9': '7#9',
  '7b5': '7b5',
  '7sus4': '7sus4',
  sus2: 'sus2',
  sus4: 'sus4',
  add9: 'add9',
  madd9: 'madd9',
  mmaj7: 'mmaj7',
  alt: 'alt',
  aug: 'aug',
  aug7: 'aug7'
};

function labelForPosition(pos: ChordsDbPosition, index: number): string {
  if (pos.baseFret === 1 && pos.frets.some((f) => f === 0)) {
    return 'Open';
  }
  if (pos.barres.length > 0) {
    return `Fret ${pos.baseFret} Barre`;
  }
  return `Pos ${index + 1} (${pos.baseFret}fr)`;
}

/**
 * Look up voicings for a chord symbol from the local @tombatossals/chords-db dataset,
 * normalized via tonal.js so aliases like Δ7, min7, ø7, or Db7 resolve seamlessly.
 */
export function lookupChordVoicings(symbol: string): ChordVoicing[] {
  const trimmed = symbol.trim();
  if (!trimmed) return [];

  const parsed = Chord.get(trimmed);
  const tonic = parsed.tonic ?? trimmed.match(/^[A-G][#b]?/)?.[0] ?? '';
  const dbKey = ROOT_KEY_MAP[tonic];
  if (!dbKey) return [];

  const entries = guitarDb.chords[dbKey];
  if (!entries || entries.length === 0) return [];

  const rawSuffix = parsed.tonic ? trimmed.slice(parsed.tonic.length).split('/')[0] : '';
  const slashPart = trimmed.includes('/') ? `/${trimmed.split('/')[1]}` : '';

  const candidateSuffixes: string[] = [];
  if (slashPart && entries.some((e) => e.suffix === slashPart)) {
    candidateSuffixes.push(slashPart);
  }
  if (rawSuffix in SUFFIX_ALIASES) {
    candidateSuffixes.push(SUFFIX_ALIASES[rawSuffix]);
  }
  if (rawSuffix) {
    candidateSuffixes.push(rawSuffix);
  }
  for (const alias of parsed.aliases) {
    if (alias in SUFFIX_ALIASES) {
      candidateSuffixes.push(SUFFIX_ALIASES[alias]);
    } else {
      candidateSuffixes.push(alias);
    }
  }
  if (!rawSuffix) {
    candidateSuffixes.push('major');
  }

  let matched: ChordsDbEntry | undefined;
  for (const suffix of candidateSuffixes) {
    matched = entries.find((entry) => entry.suffix === suffix);
    if (matched) break;
  }

  if (!matched) {
    return [
      {
        frets: [-1, -1, -1, -1, -1, -1],
        fingers: [0, 0, 0, 0, 0, 0],
        baseFret: 1,
        barres: [],
        label: 'Custom'
      }
    ];
  }

  return matched.positions.map((pos, idx) => ({
    frets: [...pos.frets],
    fingers: [...pos.fingers],
    baseFret: pos.baseFret,
    barres: [...pos.barres],
    capo: pos.capo,
    label: labelForPosition(pos, idx)
  }));
}

/**
 * Curated quick-search list of common chords for Phase 1 command/search palette.
 */
export const QUICK_CHORD_SUGGESTIONS = [
  'Cm7', 'F7', 'Bbmaj7', 'Ebmaj7', 'Am7b5', 'D7b9', 'Gm6', 'Gm7',
  'Dm7', 'G7', 'Cmaj7', 'A7', 'Em7', 'Am7', 'C', 'G', 'Am', 'F',
  'D/F#', 'G7alt', 'Bm7b5', 'E7b9', 'Fmaj7', 'Bb7'
];

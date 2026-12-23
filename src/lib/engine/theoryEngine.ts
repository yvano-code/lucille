import { Chord, Note, Scale, ScaleType } from 'tonal';

export type ScaleFamily =
  | 'major_mode'
  | 'melodic_minor'
  | 'barry_harris'
  | 'blues'
  | 'pentatonic'
  | 'flamenco_spanish'
  | 'classical_minor';

export interface ScaleDefinition {
  id: string;
  tonalName: string;
  name: string;
  family: ScaleFamily;
  intervals: string[];
  aliases: string[];
  avoidDegrees?: number[];
}

export interface FretPosition {
  string: number; // 1 (high E) to 6 (low E)
  fret: number; // 0..15
  note: string;
  interval: string;
  role: 'root' | 'chord_tone' | 'scale_tone' | 'bh_tonic' | 'bh_diminished' | 'avoid';
}

export interface MappedScaleResult {
  root: string;
  scale: ScaleDefinition;
  notes: string[];
  intervals: string[];
  chordToneMatches: string[];
  scaleOnlyNotes: string[];
  fretboardPositions: FretPosition[];
}

export interface BarryHarrisHarmonyRow {
  degree: number; // 1..8
  note: string;
  role: 'tonic' | 'diminished';
  chordSymbol: string;
  notes: string[];
  drop2VoicingHint: string;
}

export interface ScaleToChordMatch {
  scale: ScaleDefinition;
  root: string;
  tier: 'primary' | 'color_mode' | 'barry_harris' | 'blues_pentatonic';
  score: number;
  chordToneCoverage: number;
  avoidNotes: string[];
}

let customScalesRegistered = false;

export function registerCustomScales(): void {
  if (customScalesRegistered) return;
  customScalesRegistered = true;

  const customDefs: { intervals: string[]; name: string; aliases: string[] }[] = [
    // Barry Harris 8-note 6th-Diminished systems (TRD Section 3.2.D)
    {
      intervals: ['1P', '2M', '3M', '4P', '5P', '6m', '6M', '7M'],
      name: 'barry harris major 6th diminished',
      aliases: ['bh6dim']
    },
    {
      intervals: ['1P', '2M', '3m', '4P', '5P', '6m', '6M', '7M'],
      name: 'barry harris minor 6th diminished',
      aliases: ['bhm6dim']
    },
    {
      intervals: ['1P', '2M', '3M', '4P', '5P', '6m', '7m', '7M'],
      name: 'barry harris dominant 7th diminished',
      aliases: ['bh7dim']
    },
    {
      intervals: ['1P', '2M', '3M', '4P', '5d', '6m', '7m', '7M'],
      name: 'barry harris dominant 7 b5 diminished',
      aliases: ['bh7b5dim']
    },
    // Blues & Pentatonic extensions (TRD Section 4.2.1)
    {
      intervals: ['1P', '3m', '4P', '5d', '5P', '7m'],
      name: 'minor blues',
      aliases: ['minor_blues']
    },
    {
      intervals: ['1P', '2M', '3m', '3M', '5P', '6M'],
      name: 'major blues',
      aliases: ['major_blues']
    },
    {
      intervals: ['1P', '2M', '3m', '3M', '4P', '5d', '5P', '6M', '7m'],
      name: 'composite blues',
      aliases: ['composite_blues']
    },
    {
      intervals: ['1P', '2M', '3M', '5P', '7m'],
      name: 'dominant pentatonic',
      aliases: ['dom_pentatonic']
    },
    {
      intervals: ['1P', '3m', '4P', '5P', '6M'],
      name: 'minor 6 pentatonic',
      aliases: ['min6_pentatonic']
    },
    {
      intervals: ['1P', '2M', '4P', '5P', '7m'],
      name: 'suspended pentatonic',
      aliases: ['sus_pentatonic']
    },
    // Flamenco, Spanish & Classical scales (Part 5.2.1)
    {
      intervals: ['1P', '2m', '3M', '4P', '5P', '6m', '7m'],
      name: 'phrygian dominant',
      aliases: ['phrygian_dominant', 'spanish phrygian']
    },
    {
      intervals: ['1P', '2m', '3M', '4P', '5P', '6m', '7M'],
      name: 'double harmonic major',
      aliases: ['double_harmonic_major', 'flamenco']
    },
    {
      intervals: ['1P', '2m', '3m', '3M', '4P', '5P', '6m', '7m'],
      name: 'spanish 8-note',
      aliases: ['spanish_8_note']
    },
    {
      intervals: ['1P', '2M', '3m', '4P', '5P', '6m', '7M'],
      name: 'harmonic minor',
      aliases: ['harmonic_minor']
    }
  ];

  for (const def of customDefs) {
    if (ScaleType.get(def.name).empty) {
      ScaleType.add(def.intervals, def.name, def.aliases);
    }
  }
}

registerCustomScales();

export const SCALE_CATALOG: ScaleDefinition[] = [
  // Diatonic Major Modes (7)
  { id: 'ionian', tonalName: 'major', name: 'Ionian (Major)', family: 'major_mode', intervals: ['1P', '2M', '3M', '4P', '5P', '6M', '7M'], aliases: ['ionian'], avoidDegrees: [4] },
  { id: 'dorian', tonalName: 'dorian', name: 'Dorian', family: 'major_mode', intervals: ['1P', '2M', '3m', '4P', '5P', '6M', '7m'], aliases: [] },
  { id: 'phrygian', tonalName: 'phrygian', name: 'Phrygian', family: 'major_mode', intervals: ['1P', '2m', '3m', '4P', '5P', '6m', '7m'], aliases: [], avoidDegrees: [2, 6] },
  { id: 'lydian', tonalName: 'lydian', name: 'Lydian', family: 'major_mode', intervals: ['1P', '2M', '3M', '4A', '5P', '6M', '7M'], aliases: [] },
  { id: 'mixolydian', tonalName: 'mixolydian', name: 'Mixolydian', family: 'major_mode', intervals: ['1P', '2M', '3M', '4P', '5P', '6M', '7m'], aliases: [], avoidDegrees: [4] },
  { id: 'aeolian', tonalName: 'aeolian', name: 'Aeolian (Natural Minor)', family: 'major_mode', intervals: ['1P', '2M', '3m', '4P', '5P', '6m', '7m'], aliases: ['minor'], avoidDegrees: [6] },
  { id: 'locrian', tonalName: 'locrian', name: 'Locrian', family: 'major_mode', intervals: ['1P', '2m', '3m', '4P', '5d', '6m', '7m'], aliases: [], avoidDegrees: [2] },

  // Melodic Minor Modes (7)
  { id: 'melodic_minor', tonalName: 'melodic minor', name: 'Melodic Minor', family: 'melodic_minor', intervals: ['1P', '2M', '3m', '4P', '5P', '6M', '7M'], aliases: [] },
  { id: 'dorian_b2', tonalName: 'dorian b2', name: 'Dorian b2', family: 'melodic_minor', intervals: ['1P', '2m', '3m', '4P', '5P', '6M', '7m'], aliases: ['phrygian #6'] },
  { id: 'lydian_augmented', tonalName: 'lydian augmented', name: 'Lydian Augmented', family: 'melodic_minor', intervals: ['1P', '2M', '3M', '4A', '5A', '6M', '7M'], aliases: [] },
  { id: 'lydian_dominant', tonalName: 'lydian dominant', name: 'Lydian Dominant', family: 'melodic_minor', intervals: ['1P', '2M', '3M', '4A', '5P', '6M', '7m'], aliases: [] },
  { id: 'mixolydian_b6', tonalName: 'mixolydian b6', name: 'Mixolydian b6', family: 'melodic_minor', intervals: ['1P', '2M', '3M', '4P', '5P', '6m', '7m'], aliases: [] },
  { id: 'locrian_sharp2', tonalName: 'locrian #2', name: 'Locrian #2', family: 'melodic_minor', intervals: ['1P', '2M', '3m', '4P', '5d', '6m', '7m'], aliases: [] },
  { id: 'altered', tonalName: 'altered', name: 'Altered (Super Locrian)', family: 'melodic_minor', intervals: ['1P', '2m', '3m', '4d', '5d', '6m', '7m'], aliases: ['super locrian'] },

  // Barry Harris 6th-Diminished Systems (4)
  { id: 'bh6dim', tonalName: 'barry harris major 6th diminished', name: 'BH Major 6th-Dim', family: 'barry_harris', intervals: ['1P', '2M', '3M', '4P', '5P', '6m', '6M', '7M'], aliases: ['bh6dim'] },
  { id: 'bhm6dim', tonalName: 'barry harris minor 6th diminished', name: 'BH Minor 6th-Dim', family: 'barry_harris', intervals: ['1P', '2M', '3m', '4P', '5P', '6m', '6M', '7M'], aliases: ['bhm6dim'] },
  { id: 'bh7dim', tonalName: 'barry harris dominant 7th diminished', name: 'BH Dominant 7th-Dim', family: 'barry_harris', intervals: ['1P', '2M', '3M', '4P', '5P', '6m', '7m', '7M'], aliases: ['bh7dim'] },
  { id: 'bh7b5dim', tonalName: 'barry harris dominant 7 b5 diminished', name: 'BH Dom 7b5-Dim', family: 'barry_harris', intervals: ['1P', '2M', '3M', '4P', '5d', '6m', '7m', '7M'], aliases: ['bh7b5dim'] },

  // Blues & Pentatonic
  { id: 'minor_blues', tonalName: 'minor blues', name: 'Minor Blues', family: 'blues', intervals: ['1P', '3m', '4P', '5d', '5P', '7m'], aliases: ['minor_blues'] },
  { id: 'major_blues', tonalName: 'major blues', name: 'Major Blues', family: 'blues', intervals: ['1P', '2M', '3m', '3M', '5P', '6M'], aliases: ['major_blues'] },
  { id: 'major_pentatonic', tonalName: 'major pentatonic', name: 'Major Pentatonic', family: 'pentatonic', intervals: ['1P', '2M', '3M', '5P', '6M'], aliases: [] },
  { id: 'minor_pentatonic', tonalName: 'minor pentatonic', name: 'Minor Pentatonic', family: 'pentatonic', intervals: ['1P', '3m', '4P', '5P', '7m'], aliases: [] },
  { id: 'dom_pentatonic', tonalName: 'dominant pentatonic', name: 'Dominant Pentatonic', family: 'pentatonic', intervals: ['1P', '2M', '3M', '5P', '7m'], aliases: ['dom_pentatonic'] },

  // Flamenco, Spanish & Classical Minor
  { id: 'phrygian_dominant', tonalName: 'phrygian dominant', name: 'Phrygian Dominant (Spanish)', family: 'flamenco_spanish', intervals: ['1P', '2m', '3M', '4P', '5P', '6m', '7m'], aliases: ['spanish phrygian'] },
  { id: 'double_harmonic_major', tonalName: 'double harmonic major', name: 'Flamenco (Double Harm Maj)', family: 'flamenco_spanish', intervals: ['1P', '2m', '3M', '4P', '5P', '6m', '7M'], aliases: ['flamenco'] },
  { id: 'spanish_8_note', tonalName: 'spanish 8-note', name: 'Spanish 8-Note Hybrid', family: 'flamenco_spanish', intervals: ['1P', '2m', '3m', '3M', '4P', '5P', '6m', '7m'], aliases: [] },
  { id: 'harmonic_minor', tonalName: 'harmonic minor', name: 'Harmonic Minor (Classical)', family: 'classical_minor', intervals: ['1P', '2M', '3m', '4P', '5P', '6m', '7M'], aliases: [] }
];

export function getScaleDefinition(id: string): ScaleDefinition {
  return SCALE_CATALOG.find((s) => s.id === id || s.tonalName === id) ?? SCALE_CATALOG[0];
}

export function getScaleNotes(root: string, scaleId: string): { notes: string[]; intervals: string[] } {
  registerCustomScales();
  const def = getScaleDefinition(scaleId);
  const res = Scale.get(`${root} ${def.tonalName}`);
  return {
    notes: res.notes,
    intervals: res.intervals.length > 0 ? res.intervals : def.intervals
  };
}

function chromaOf(note: string): number {
  return Note.chroma(note) ?? -1;
}

export function mapScaleToFretboard(
  root: string,
  scaleId: string,
  tuning: string[],
  activeChordSymbol?: string,
  maxFret = 15
): MappedScaleResult {
  registerCustomScales();
  const def = getScaleDefinition(scaleId);
  const { notes, intervals } = getScaleNotes(root, def.id);
  const rootChroma = chromaOf(root);

  const chordInfo = activeChordSymbol ? Chord.get(activeChordSymbol) : null;
  const chordChromas = new Set<number>(
    chordInfo && !chordInfo.empty ? chordInfo.notes.map(chromaOf).filter((c) => c >= 0) : []
  );

  const chromaToNoteAndRole = new Map<
    number,
    { note: string; interval: string; role: FretPosition['role'] }
  >();

  const chordToneMatches: string[] = [];
  const scaleOnlyNotes: string[] = [];

  notes.forEach((n, idx) => {
    const ch = chromaOf(n);
    if (ch < 0) return;
    const interval = intervals[idx] ?? '1P';
    const degree = idx + 1;
    let role: FretPosition['role'] = 'scale_tone';

    if (ch === rootChroma) {
      role = 'root';
    } else if (def.family === 'barry_harris') {
      role = degree % 2 === 1 ? 'bh_tonic' : 'bh_diminished';
    } else if (chordChromas.has(ch)) {
      role = 'chord_tone';
    } else if (def.avoidDegrees?.includes(degree)) {
      role = 'avoid';
    }

    if (chordChromas.has(ch)) {
      chordToneMatches.push(n);
    } else {
      scaleOnlyNotes.push(n);
    }

    chromaToNoteAndRole.set(ch, { note: n, interval, role });
  });

  const fretboardPositions: FretPosition[] = [];
  // tuning is [lowE, A, D, G, B, highE] -> string 6 down to 1
  for (let strIdx = 0; strIdx < tuning.length; strIdx++) {
    const openMidi = Note.midi(tuning[strIdx]);
    if (openMidi === null) continue;
    const stringNumber = tuning.length - strIdx;

    for (let fret = 0; fret <= maxFret; fret++) {
      const midi = openMidi + fret;
      const pc = ((midi % 12) + 12) % 12;
      const match = chromaToNoteAndRole.get(pc);
      if (match) {
        fretboardPositions.push({
          string: stringNumber,
          fret,
          note: match.note,
          interval: match.interval,
          role: match.role
        });
      }
    }
  }

  return {
    root,
    scale: def,
    notes,
    intervals,
    chordToneMatches,
    scaleOnlyNotes,
    fretboardPositions
  };
}

const suggestionMemo = new Map<string, ScaleToChordMatch[]>();

export function suggestScalesForChord(symbol: string, keyCenter?: string): ScaleToChordMatch[] {
  const cacheKey = `${symbol}::${keyCenter ?? ''}`;
  const cached = suggestionMemo.get(cacheKey);
  if (cached) return cached;

  registerCustomScales();
  const parsed = Chord.get(symbol);
  if (parsed.empty || !parsed.tonic) {
    return [];
  }

  const root = parsed.tonic;
  const chordChromas = parsed.notes.map(chromaOf).filter((c) => c >= 0);
  const keyChromas = keyCenter
    ? new Set(Scale.get(`${keyCenter} major`).notes.map(chromaOf).filter((c) => c >= 0))
    : null;

  const results: ScaleToChordMatch[] = [];

  for (const scale of SCALE_CATALOG) {
    const { notes } = getScaleNotes(root, scale.id);
    const scaleChromas = new Set(notes.map(chromaOf).filter((c) => c >= 0));

    let covered = 0;
    for (const ch of chordChromas) {
      if (scaleChromas.has(ch)) covered++;
    }
    const coverage = chordChromas.length > 0 ? covered / chordChromas.length : 0;
    if (coverage < 0.7) continue;

    let keyFit = 0;
    if (keyChromas && notes.length > 0) {
      let inKey = 0;
      for (const n of notes) {
        if (keyChromas.has(chromaOf(n))) inKey++;
      }
      keyFit = inKey / notes.length;
    }

    const avoidNotes: string[] = [];
    for (const deg of scale.avoidDegrees ?? []) {
      const noteAtDeg = notes[deg - 1];
      if (noteAtDeg && !chordChromas.includes(chromaOf(noteAtDeg))) {
        avoidNotes.push(noteAtDeg);
      }
    }

    let tier: ScaleToChordMatch['tier'] = 'color_mode';
    if (scale.family === 'barry_harris') {
      tier = 'barry_harris';
    } else if (scale.family === 'blues' || scale.family === 'pentatonic') {
      tier = 'blues_pentatonic';
    } else if (coverage === 1 && scale.family === 'major_mode') {
      tier = 'primary';
    }

    const score = Math.round(
      coverage * 70 +
        keyFit * 20 +
        (scale.family === 'major_mode' ? 8 : 0) +
        (scale.family === 'barry_harris' ? 6 : 0) -
        avoidNotes.length * 3
    );

    results.push({
      scale,
      root,
      tier,
      score: Math.max(0, Math.min(100, score)),
      chordToneCoverage: coverage,
      avoidNotes
    });
  }

  results.sort((a, b) => b.score - a.score);
  const top = results.slice(0, 8);
  suggestionMemo.set(cacheKey, top);
  return top;
}

export type BarryHarrisVariant = 'bh6dim' | 'bhm6dim' | 'bh7dim' | 'bh7b5dim';

export function buildBarryHarrisTable(
  keyRoot: string,
  variant: BarryHarrisVariant = 'bh6dim'
): BarryHarrisHarmonyRow[] {
  registerCustomScales();
  const { notes } = getScaleNotes(keyRoot, variant);
  if (notes.length !== 8) return [];

  const tonicChordBase =
    variant === 'bh6dim'
      ? `${keyRoot}6`
      : variant === 'bhm6dim'
        ? `${keyRoot}m6`
        : variant === 'bh7b5dim'
          ? `${keyRoot}7b5`
          : `${keyRoot}7`;

  const rows: BarryHarrisHarmonyRow[] = [];
  for (let i = 0; i < 8; i++) {
    const degree = i + 1;
    const isTonic = degree % 2 === 1;
    const note = notes[i];
    const chordNotes = [
      notes[i % 8],
      notes[(i + 2) % 8],
      notes[(i + 4) % 8],
      notes[(i + 6) % 8]
    ];

    let chordSymbol: string;
    if (isTonic) {
      if (i === 0) {
        chordSymbol = tonicChordBase;
      } else if (i === 6 && variant === 'bh6dim') {
        chordSymbol = `${tonicChordBase}/${note} (${note}m7)`;
      } else if (i === 6 && variant === 'bhm6dim') {
        chordSymbol = `${tonicChordBase}/${note} (${note}m7b5)`;
      } else {
        chordSymbol = `${tonicChordBase}/${note}`;
      }
    } else {
      chordSymbol = `${note}°7`;
    }

    rows.push({
      degree,
      note,
      role: isTonic ? 'tonic' : 'diminished',
      chordSymbol,
      notes: chordNotes,
      drop2VoicingHint: `Strings 4-3-2-1 / 5-4-3-2 (${chordNotes.join('–')})`
    });
  }

  return rows;
}

export type BoxPositionFilter = 'all' | 1 | 2 | 3 | 4 | 5;

/**
 * Computes the fret span [minFret, maxFret] for one of the 5 CAGED/Pentatonic
 * box positions anchored around the lowest root on string 6 (or 5) in the active tuning.
 */
export function getBoxFretWindow(
  root: string,
  tuning: string[],
  box: BoxPositionFilter
): [number, number] {
  if (box === 'all') return [0, 15];

  const lowStringMidi = Note.midi(tuning[0]) ?? 40;
  const rootChroma = Note.chroma(root) ?? 0;
  const openChroma = ((lowStringMidi % 12) + 12) % 12;
  const baseRootFret = ((rootChroma - openChroma) % 12 + 12) % 12;

  const boxOffsets: Record<1 | 2 | 3 | 4 | 5, [number, number]> = {
    1: [0, 4],
    2: [2, 6],
    3: [4, 8],
    4: [7, 11],
    5: [9, 13]
  };

  const [offMin, offMax] = boxOffsets[box];
  let start = baseRootFret + offMin;
  let end = baseRootFret + offMax;
  if (start > 12) {
    start -= 12;
    end -= 12;
  }
  return [Math.max(0, start), Math.min(15, end)];
}

export function filterPositionsByBox(
  positions: FretPosition[],
  root: string,
  tuning: string[],
  box: BoxPositionFilter
): FretPosition[] {
  if (box === 'all') return positions;
  const [minFret, maxFret] = getBoxFretWindow(root, tuning, box);
  return positions.filter((p) => p.fret >= minFret && p.fret <= maxFret);
}

export interface BarryHarrisBorrowingHint {
  sourceChord: string;
  borrowedFrom: string;
  resultingChord: string;
  notes: string[];
}

const JAZZ_CHROMATIC_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function getBarryHarrisBorrowingHints(
  keyRoot: string,
  variant: BarryHarrisVariant = 'bh6dim'
): BarryHarrisBorrowingHint[] {
  const { notes } = getScaleNotes(keyRoot, variant);
  if (notes.length !== 8) return [];

  // Degree 8 (index 7) diminished chord generates 4 related dominant 7th chords
  // by lowering any single tone by 1 semitone (TRD Section 5.1.4)
  const dimNotes = [notes[1], notes[3], notes[5], notes[7]];
  return dimNotes.map((n) => {
    const ch = Note.chroma(n) ?? 0;
    const loweredChroma = ((ch - 1) % 12 + 12) % 12;
    const domRoot = JAZZ_CHROMATIC_ROOTS[loweredChroma] ?? Note.simplify(Note.transpose(n, '-2m'));
    return {
      sourceChord: `${notes[7]}°7`,
      borrowedFrom: `Lower ${n} → ${domRoot}`,
      resultingChord: `${domRoot}7`,
      notes: dimNotes.map((dn) => (dn === n ? domRoot : dn))
    };
  });
}

export type ArpeggioTypeId = 'triad' | 'seventh' | 'shell' | 'ninth' | 'upper_structure';

export interface ArpeggioFretPosition {
  string: number; // 1 (high E) to 6 (low E)
  fret: number; // 0..15
  midi: number;
  note: string;
  degreeLabel: string;
  role: 'root' | 'guide_tone' | 'extension';
}

export interface MappedArpeggioResult {
  symbol: string;
  root: string;
  arpeggioType: ArpeggioTypeId;
  label: string;
  notes: string[];
  intervals: string[];
  degreeLabels: string[];
  upperStructureHint?: {
    symbol: string;
    description: string;
    notes: string[];
  };
  fretboardPositions: ArpeggioFretPosition[];
}

function intervalToDegreeLabel(ivl: string): string {
  const map: Record<string, string> = {
    '1P': '1',
    '2m': 'b9',
    '2M': '9',
    '2A': '#9',
    '3m': 'b3',
    '3M': '3',
    '4P': '11',
    '4A': '#11',
    '5d': 'b5',
    '5P': '5',
    '5A': '#5',
    '6m': 'b13',
    '6M': '6',
    '7d': 'bb7',
    '7m': 'b7',
    '7M': '7',
    '9m': 'b9',
    '9M': '9',
    '9A': '#9'
  };
  return map[ivl] ?? ivl;
}

export function mapArpeggioToFretboard(
  symbol: string,
  arpeggioType: ArpeggioTypeId,
  tuning: string[],
  maxFret = 15
): MappedArpeggioResult {
  const mainSymbol = symbol.split('/')[0].trim() || 'C';
  const parsed = Chord.get(mainSymbol);
  const root = parsed.tonic || 'C';
  const baseNotes = parsed.notes.length > 0 ? parsed.notes : ['C', 'E', 'G', 'B'];
  const baseIntervals = parsed.intervals.length > 0 ? parsed.intervals : ['1P', '3M', '5P', '7M'];

  let selectedPairs: { note: string; interval: string }[] = [];

  if (arpeggioType === 'triad') {
    selectedPairs = baseNotes.slice(0, 3).map((n, i) => ({
      note: n,
      interval: baseIntervals[i] ?? '1P'
    }));
  } else if (arpeggioType === 'shell') {
    const idxs = baseNotes.length >= 4 ? [0, 1, 3] : [0, 1, 2];
    selectedPairs = idxs
      .filter((i) => i < baseNotes.length)
      .map((i) => ({ note: baseNotes[i], interval: baseIntervals[i] ?? '1P' }));
  } else if (arpeggioType === 'ninth') {
    const seventhPairs = baseNotes.slice(0, 4).map((n, i) => ({
      note: n,
      interval: baseIntervals[i] ?? '1P'
    }));
    const hasNinth = baseIntervals.some((iv) => iv.startsWith('2') || iv.startsWith('9'));
    if (hasNinth) {
      for (let i = 4; i < baseNotes.length; i++) {
        seventhPairs.push({ note: baseNotes[i], interval: baseIntervals[i] ?? '9M' });
      }
    } else {
      const ninthInterval = /b9/i.test(mainSymbol)
        ? '2m'
        : /#9/i.test(mainSymbol)
          ? '2A'
          : '2M';
      seventhPairs.push({
        note: Note.simplify(Note.transpose(root, ninthInterval)),
        interval: ninthInterval
      });
    }
    selectedPairs = seventhPairs;
  } else if (arpeggioType === 'upper_structure') {
    // Upper structure built from the 3rd (or b3rd) up through the 9th
    const ninthInterval = /b9/i.test(mainSymbol)
      ? '2m'
      : /#9/i.test(mainSymbol)
        ? '2A'
        : '2M';
    const thirdNote = baseNotes[1] ?? Note.simplify(Note.transpose(root, '3M'));
    const fifthNote = baseNotes[2] ?? Note.simplify(Note.transpose(root, '5P'));
    const seventhNote = baseNotes[3] ?? Note.simplify(Note.transpose(root, '7m'));
    const ninthNote =
      baseNotes[4] ?? Note.simplify(Note.transpose(root, ninthInterval));

    selectedPairs = [
      { note: thirdNote, interval: baseIntervals[1] ?? '3M' },
      { note: fifthNote, interval: baseIntervals[2] ?? '5P' },
      { note: seventhNote, interval: baseIntervals[3] ?? '7m' },
      { note: ninthNote, interval: ninthInterval }
    ];
  } else {
    // 'seventh'
    selectedPairs = baseNotes.slice(0, 4).map((n, i) => ({
      note: n,
      interval: baseIntervals[i] ?? '1P'
    }));
  }

  const chromaMap = new Map<
    number,
    { note: string; degreeLabel: string; role: ArpeggioFretPosition['role'] }
  >();
  for (const pair of selectedPairs) {
    const ch = chromaOf(pair.note);
    if (ch < 0) continue;
    const deg = intervalToDegreeLabel(pair.interval);
    let role: ArpeggioFretPosition['role'] = 'extension';
    if (pair.interval === '1P') role = 'root';
    else if (
      pair.interval === '3m' ||
      pair.interval === '3M' ||
      pair.interval === '7m' ||
      pair.interval === '7M' ||
      pair.interval === '7d'
    ) {
      role = 'guide_tone';
    }
    chromaMap.set(ch, { note: Note.simplify(pair.note) || pair.note, degreeLabel: deg, role });
  }

  const fretboardPositions: ArpeggioFretPosition[] = [];
  for (let strIdx = 0; strIdx < tuning.length; strIdx++) {
    const openMidi = Note.midi(tuning[strIdx]);
    if (openMidi === null) continue;
    const stringNumber = tuning.length - strIdx;

    for (let fret = 0; fret <= maxFret; fret++) {
      const midi = openMidi + fret;
      const pc = ((midi % 12) + 12) % 12;
      const match = chromaMap.get(pc);
      if (match) {
        fretboardPositions.push({
          string: stringNumber,
          fret,
          midi,
          note: match.note,
          degreeLabel: match.degreeLabel,
          role: match.role
        });
      }
    }
  }

  const thirdRoot = baseNotes[1] ? Note.simplify(baseNotes[1]) : '';
  const thirdIvl = baseIntervals[1] ?? '3M';
  const seventhIvl = baseIntervals[3] ?? '7m';
  let upperQuality = 'm7';
  if (thirdIvl === '3m' && seventhIvl === '7M') upperQuality = 'maj7';
  else if (thirdIvl === '3M' && seventhIvl === '7m') upperQuality = 'm7b5';
  else if (thirdIvl === '3m' && seventhIvl === '7m') upperQuality = 'maj7';

  const typeLabelMap: Record<ArpeggioTypeId, string> = {
    triad: 'Triad',
    seventh: '7th Arpeggio',
    shell: 'Shell (1–3–7)',
    ninth: '9th Arpeggio',
    upper_structure: `Upper Structure (${thirdRoot}${upperQuality})`
  };

  return {
    symbol: mainSymbol,
    root,
    arpeggioType,
    label: typeLabelMap[arpeggioType],
    notes: selectedPairs.map((p) => Note.simplify(p.note) || p.note),
    intervals: selectedPairs.map((p) => p.interval),
    degreeLabels: selectedPairs.map((p) => intervalToDegreeLabel(p.interval)),
    upperStructureHint: thirdRoot
      ? {
          symbol: `${thirdRoot}${upperQuality}`,
          description: `Superimpose ${thirdRoot}${upperQuality} from the ${intervalToDegreeLabel(thirdIvl)} of ${mainSymbol}`,
          notes: [
            baseNotes[1] ?? thirdRoot,
            baseNotes[2] ?? '',
            baseNotes[3] ?? '',
            Note.simplify(Note.transpose(root, '2M'))
          ].filter(Boolean)
        }
      : undefined,
    fretboardPositions
  };
}

export function filterArpeggioPositionsByBox(
  positions: ArpeggioFretPosition[],
  root: string,
  tuning: string[],
  box: BoxPositionFilter
): ArpeggioFretPosition[] {
  if (box === 'all') return positions;
  const [minFret, maxFret] = getBoxFretWindow(root, tuning, box);
  return positions.filter((p) => p.fret >= minFret && p.fret <= maxFret);
}

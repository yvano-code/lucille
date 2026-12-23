import { Chord, Note, Scale } from 'tonal';
import type { ChordCardItem } from '../types/schema';

export type HarmonicFunction = 'tonic' | 'predominant' | 'dominant' | 'passing';

export interface ChordAnalysisTag {
  chordId: string;
  symbol: string;
  romanNumeral: string;
  harmonicFunction: HarmonicFunction;
  modalInterchangeSource?: string;
}

export interface CadenceMatch {
  type: 'major_ii_v_i' | 'minor_ii_v_i' | 'backdoor_ii_v' | 'andalusian';
  label: string;
  startIndex: number;
  endIndex: number;
  symbols: string[];
}

export interface SubstitutionCandidate {
  rule: 'tritone_sub' | 'related_ii_v' | 'backdoor_sub' | 'diatonic_parallel';
  label: string;
  suggestedSymbols: string[];
  rationale: string;
}

export type WalkingApproachStyle = 'chromatic' | 'diatonic' | 'fifth';

export interface WalkingBassNote {
  chordId: string;
  beat: number; // 1..4
  note: string;
  midi: number;
  role: 'root' | 'chord_tone' | 'passing' | 'approach';
}

export interface EuclideanPatternResult {
  k: number;
  n: number;
  rotation: number;
  steps: (0 | 1)[];
  density: number;
}

const MAJOR_ROMAN = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII'];

export function analyzeRomanNumeral(symbol: string, keyCenter: string): ChordAnalysisTag & { chordId: string } {
  const parsed = Chord.get(symbol);
  const keyRoot = keyCenter.replace(/m(inor)?$/i, '').trim() || 'C';
  const keyChroma = Note.chroma(keyRoot) ?? 0;

  if (parsed.empty || !parsed.tonic) {
    return {
      chordId: '',
      symbol,
      romanNumeral: symbol,
      harmonicFunction: 'tonic'
    };
  }

  const rootChroma = Note.chroma(parsed.tonic) ?? 0;
  const intervalSemis = ((rootChroma - keyChroma) % 12 + 12) % 12;
  const isMinorQuality =
    parsed.quality === 'Minor' ||
    parsed.quality === 'Diminished' ||
    /\bm(?!aj)/i.test(symbol);
  const isHalfDim = /m7b5|ø/i.test(symbol);
  const isDim = /dim|°/i.test(symbol) && !isHalfDim;
  const isDom7 = /^[^m]*(7|9|11|13|alt)/i.test(symbol.slice(parsed.tonic.length)) && !/maj/i.test(symbol);

  let numeral = MAJOR_ROMAN[intervalSemis] ?? 'I';
  if (isMinorQuality) numeral = numeral.toLowerCase();
  if (isHalfDim) numeral += 'ø7';
  else if (isDim) numeral += '°7';
  else if (isDom7) numeral += '7';
  else if (/maj7|Δ/i.test(symbol)) numeral += 'Δ7';
  else if (/m7/i.test(symbol)) numeral += '7';

  let harmonicFunction: HarmonicFunction = 'tonic';
  if (intervalSemis === 7 || intervalSemis === 11 || (intervalSemis === 1 && isDom7)) {
    harmonicFunction = 'dominant';
  } else if (intervalSemis === 2 || intervalSemis === 5 || intervalSemis === 10) {
    harmonicFunction = 'predominant';
  } else if (isDim) {
    harmonicFunction = 'passing';
  }

  let modalInterchangeSource: string | undefined;
  if (intervalSemis === 10 && !isDom7) modalInterchangeSource = 'Aeolian / Mixolydian';
  if (intervalSemis === 8) modalInterchangeSource = 'Aeolian';
  if (intervalSemis === 1 && !isDom7) modalInterchangeSource = 'Phrygian';
  if (intervalSemis === 5 && isMinorQuality) modalInterchangeSource = 'Aeolian';

  return {
    chordId: '',
    symbol,
    romanNumeral: numeral,
    harmonicFunction,
    modalInterchangeSource
  };
}

export function detectCadences(chords: ChordCardItem[]): CadenceMatch[] {
  const matches: CadenceMatch[] = [];

  for (let i = 0; i < chords.length; i++) {
    if (i + 2 < chords.length) {
      const c0 = Chord.get(chords[i].symbol);
      const c1 = Chord.get(chords[i + 1].symbol);
      const c2 = Chord.get(chords[i + 2].symbol);

      if (!c0.empty && !c1.empty && !c2.empty && c0.tonic && c1.tonic && c2.tonic) {
        const ch0 = Note.chroma(c0.tonic) ?? 0;
        const ch1 = Note.chroma(c1.tonic) ?? 0;
        const ch2 = Note.chroma(c2.tonic) ?? 0;

        const d01 = ((ch1 - ch0) % 12 + 12) % 12;
        const d12 = ((ch2 - ch1) % 12 + 12) % 12;

        // Major ii-V-I (+5, +5 semitones)
        if (d01 === 5 && d12 === 5) {
          const isMinorTarget = /m(?!aj)/i.test(chords[i + 2].symbol) || /m7b5|ø/i.test(chords[i].symbol);
          matches.push({
            type: isMinorTarget ? 'minor_ii_v_i' : 'major_ii_v_i',
            label: isMinorTarget ? `Minor ii–V–i (${c2.tonic}m)` : `Major ii–V–I (${c2.tonic})`,
            startIndex: i,
            endIndex: i + 2,
            symbols: [chords[i].symbol, chords[i + 1].symbol, chords[i + 2].symbol]
          });
        }
        // Backdoor iv7 -> bVII7 -> I (+5, +2 semitones)
        else if (d01 === 5 && d12 === 2) {
          matches.push({
            type: 'backdoor_ii_v',
            label: `Backdoor ii–V (${c2.tonic})`,
            startIndex: i,
            endIndex: i + 2,
            symbols: [chords[i].symbol, chords[i + 1].symbol, chords[i + 2].symbol]
          });
        }
      }
    }

    // Andalusian 4-chord descent: i -> bVII -> bVI -> V7 (-2, -2, -1 semitones)
    if (i + 3 < chords.length) {
      const chs = chords.slice(i, i + 4).map((c) => Note.chroma(Chord.get(c.symbol).tonic ?? '') ?? -1);
      if (chs.every((x) => x >= 0)) {
        const d0 = ((chs[1] - chs[0]) % 12 + 12) % 12;
        const d1 = ((chs[2] - chs[1]) % 12 + 12) % 12;
        const d2 = ((chs[3] - chs[2]) % 12 + 12) % 12;
        if (d0 === 10 && d1 === 10 && d2 === 11) {
          matches.push({
            type: 'andalusian',
            label: 'Andalusian Cadence',
            startIndex: i,
            endIndex: i + 3,
            symbols: chords.slice(i, i + 4).map((c) => c.symbol)
          });
        }
      }
    }
  }

  return matches;
}

export function generateSubstitutions(symbol: string): SubstitutionCandidate[] {
  const parsed = Chord.get(symbol);
  if (parsed.empty || !parsed.tonic) return [];

  const root = parsed.tonic;
  const suffix = symbol.slice(root.length);
  const candidates: SubstitutionCandidate[] = [];

  const isDominant = /^(7|9|13|7b9|7#9|7alt)/.test(suffix) && !/maj/i.test(suffix);
  const isMajor = /^(maj7|6|69|)$/.test(suffix);

  if (isDominant) {
    const tritoneRoot = Note.simplify(Note.transpose(root, '4A'));
    candidates.push({
      rule: 'tritone_sub',
      label: 'Tritone Sub (subV7)',
      suggestedSymbols: [`${tritoneRoot}7`],
      rationale: `Shares the exact 3rd & b7th guide tones with ${symbol}.`
    });

    const relatedIiRoot = Note.simplify(Note.transpose(root, '5P'));
    candidates.push({
      rule: 'related_ii_v',
      label: 'Related ii–V Split',
      suggestedSymbols: [`${relatedIiRoot}m7`, symbol],
      rationale: `Expands ${symbol} into a predominant-dominant pair.`
    });

    const backdoorRoot = Note.simplify(Note.transpose(root, '3m'));
    candidates.push({
      rule: 'backdoor_sub',
      label: 'Backdoor bVII7',
      suggestedSymbols: [`${backdoorRoot}7`],
      rationale: `Parallel minor modal-interchange dominant substitute.`
    });
  } else if (isMajor) {
    const relMinor = Note.simplify(Note.transpose(root, '6M'));
    const mediant = Note.simplify(Note.transpose(root, '3M'));
    candidates.push({
      rule: 'diatonic_parallel',
      label: 'Tonic Substitute (vi7 / iii7)',
      suggestedSymbols: [`${relMinor}m7`],
      rationale: `Relative minor shares 3 chord tones with ${symbol} (${mediant}m7 also shares tonic color).`
    });
  }

  return candidates;
}

function clampBassMidi(midi: number): number {
  let m = midi;
  while (m < 40) m += 12; // E2 minimum
  while (m > 62) m -= 12; // D4 maximum
  return m;
}

/**
 * 4-beat Walking Bassline Generator (TRD Section 3.7.3):
 * Beat 1 = root, Beats 2-3 = chord/scale tones, Beat 4 = approach tone to next chord root.
 */
export function generateWalkingBassline(
  chords: ChordCardItem[],
  approachStyle: WalkingApproachStyle = 'chromatic'
): WalkingBassNote[] {
  const result: WalkingBassNote[] = [];
  if (chords.length === 0) return result;

  for (let i = 0; i < chords.length; i++) {
    const card = chords[i];
    const parsed = Chord.get(card.symbol);
    const root = parsed.tonic ?? 'C';
    const rootMidi = clampBassMidi(Note.midi(`${root}2`) ?? 48);

    const chordNotes = parsed.notes.length > 0 ? parsed.notes : [root];
    const thirdNote = chordNotes[1] ?? root;
    const fifthNote = chordNotes[2] ?? root;

    const thirdMidi = clampBassMidi(Note.midi(`${thirdNote}2`) ?? rootMidi + 4);
    const fifthMidi = clampBassMidi(Note.midi(`${fifthNote}2`) ?? rootMidi + 7);

    const nextCard = chords[(i + 1) % chords.length];
    const nextRoot = Chord.get(nextCard.symbol).tonic ?? root;
    const nextRootMidi = clampBassMidi(Note.midi(`${nextRoot}2`) ?? rootMidi);

    let approachMidi = nextRootMidi - 1;
    if (approachStyle === 'diatonic') {
      const scaleNotes = Scale.get(`${root} major`).notes;
      const stepNote = scaleNotes[6] ?? thirdNote;
      approachMidi = clampBassMidi(Note.midi(`${stepNote}2`) ?? nextRootMidi - 2);
    } else if (approachStyle === 'fifth') {
      approachMidi = clampBassMidi(nextRootMidi + 7);
    } else {
      approachMidi = clampBassMidi(nextRootMidi + (i % 2 === 0 ? -1 : 1));
    }

    const beats: { beat: number; midi: number; role: WalkingBassNote['role'] }[] = [
      { beat: 1, midi: rootMidi, role: 'root' },
      { beat: 2, midi: thirdMidi, role: 'chord_tone' },
      { beat: 3, midi: fifthMidi, role: 'chord_tone' },
      { beat: 4, midi: approachMidi, role: 'approach' }
    ];

    for (const b of beats) {
      result.push({
        chordId: card.id,
        beat: b.beat,
        note: Note.fromMidi(b.midi),
        midi: b.midi,
        role: b.role
      });
    }
  }

  return result;
}

/**
 * Bjorklund Euclidean Rhythm Generator E(k, n, r) (TRD Section 3.7.4).
 * Distributes k pulses as evenly as possible across n steps.
 */
export function generateEuclideanPattern(
  kRaw: number,
  nRaw: number,
  rotationRaw = 0
): EuclideanPatternResult {
  const n = Math.max(1, Math.min(32, Math.round(nRaw)));
  const k = Math.max(0, Math.min(n, Math.round(kRaw)));
  const rotation = ((Math.round(rotationRaw) % n) + n) % n;

  if (k === 0) {
    return { k, n, rotation, steps: new Array<0 | 1>(n).fill(0), density: 0 };
  }
  if (k === n) {
    return { k, n, rotation, steps: new Array<0 | 1>(n).fill(1), density: 1 };
  }

  let groups: (0 | 1)[][] = [
    ...Array.from({ length: k }, () => [1 as const]),
    ...Array.from({ length: n - k }, () => [0 as const])
  ];

  while (true) {
    const last = groups[groups.length - 1];
    let splitIdx = groups.length;
    for (let i = groups.length - 1; i >= 0; i--) {
      if (groups[i].length !== last.length || groups[i].join(',') !== last.join(',')) {
        splitIdx = i + 1;
        break;
      }
      if (i === 0) splitIdx = 0;
    }
    const remainderCount = groups.length - splitIdx;
    if (remainderCount <= 1 || splitIdx === 0) break;

    const pairs = Math.min(splitIdx, remainderCount);
    const nextGroups: (0 | 1)[][] = [];
    for (let i = 0; i < pairs; i++) {
      nextGroups.push([...groups[i], ...groups[groups.length - 1 - i]]);
    }
    for (let i = pairs; i < splitIdx; i++) {
      nextGroups.push(groups[i]);
    }
    for (let i = splitIdx; i < groups.length - pairs; i++) {
      nextGroups.push(groups[i]);
    }
    groups = nextGroups;
  }

  const flat = groups.flat();
  const rotated = flat.map((_, idx) => flat[(idx - rotation + n) % n]);

  return {
    k,
    n,
    rotation,
    steps: rotated,
    density: Number((k / n).toFixed(3))
  };
}

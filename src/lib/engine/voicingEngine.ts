import { Chord, Note } from 'tonal';
import type {
  ChartSection,
  ChordCardItem,
  ChordVoicing,
  TuningPresetId,
  VoiceLeadingMode
} from '../types/schema';
import { lookupChordVoicings } from './chordDb';

export type TuningTransformMode = 'shape_shift' | 'keep_shapes';

function absoluteFret(relFret: number, baseFret: number): number {
  if (relFret <= 0) return relFret;
  return baseFret > 1 ? relFret + baseFret - 1 : relFret;
}

export function getVoicingStats(voicing: ChordVoicing): {
  avgFret: number;
  minFret: number;
  maxFret: number;
  fretSpan: number;
  soundingNotesCount: number;
} {
  const fretted: number[] = [];
  let soundingNotesCount = 0;

  for (const rel of voicing.frets) {
    if (rel >= 0) soundingNotesCount++;
    if (rel > 0) {
      fretted.push(absoluteFret(rel, voicing.baseFret));
    }
  }

  if (fretted.length === 0) {
    return { avgFret: 0, minFret: 0, maxFret: 0, fretSpan: 0, soundingNotesCount };
  }

  const minFret = Math.min(...fretted);
  const maxFret = Math.max(...fretted);
  const avgFret = fretted.reduce((a, b) => a + b, 0) / fretted.length;

  return {
    avgFret,
    minFret,
    maxFret,
    fretSpan: maxFret - minFret,
    soundingNotesCount
  };
}

export function getVoicingPitchClasses(voicing: ChordVoicing, tuning: string[]): Set<number> {
  const pcs = new Set<number>();
  for (let i = 0; i < voicing.frets.length; i++) {
    const rel = voicing.frets[i];
    if (rel < 0) continue;
    const openMidi = Note.midi(tuning[i]);
    if (openMidi === null) continue;
    const abs = absoluteFret(rel, voicing.baseFret);
    pcs.add(((openMidi + abs) % 12 + 12) % 12);
  }
  return pcs;
}

export function getVoicingMidiNotes(voicing: ChordVoicing, tuning: string[]): number[] {
  const midis: number[] = [];
  for (let i = 0; i < voicing.frets.length; i++) {
    const rel = voicing.frets[i];
    if (rel < 0) continue;
    const openMidi = Note.midi(tuning[i]);
    if (openMidi === null) continue;
    midis.push(openMidi + absoluteFret(rel, voicing.baseFret));
  }
  return midis;
}

function isStandardTuning(tuning: string[]): boolean {
  const std = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
  return tuning.length === 6 && tuning.every((n, i) => Note.midi(n) === Note.midi(std[i]));
}

/**
 * Bounded constraint solver for alternate tunings (Drop D, Open G/D, DADGAD, Eb, Custom)
 * or chords missing from chords-db (TRD Section 3.2.C).
 */
export function solveAlternateTuningVoicings(
  symbol: string,
  tuning: string[],
  maxResults = 6
): ChordVoicing[] {
  const mainSymbol = symbol.split('/')[0];
  const slashBass = symbol.includes('/') ? symbol.split('/')[1] : null;
  const parsed = Chord.get(mainSymbol);
  if (parsed.empty || !parsed.tonic) return [];

  const noteChromas = parsed.notes
    .map((n) => Note.chroma(n))
    .filter((c): c is number => c !== undefined && c >= 0);
  if (noteChromas.length === 0) return [];

  const rootChroma = Note.chroma(slashBass ?? parsed.tonic) ?? noteChromas[0];
  const requiredChromas = new Set<number>();
  requiredChromas.add(noteChromas[0]); // Root
  if (noteChromas.length > 1) requiredChromas.add(noteChromas[1]); // 3rd / sus
  if (noteChromas.length > 3) requiredChromas.add(noteChromas[3]); // 7th / 6th
  const allowedChromas = new Set<number>(noteChromas);
  if (slashBass) {
    const bassChroma = Note.chroma(slashBass);
    if (bassChroma !== undefined && bassChroma >= 0) {
      requiredChromas.add(bassChroma);
      allowedChromas.add(bassChroma);
    }
  }

  const openMidis = tuning.map((n) => Note.midi(n) ?? 40);
  const candidatesPerString = openMidis.map((openMidi) => {
    const frets: number[] = [-1];
    for (let f = 0; f <= 14; f++) {
      const pc = ((openMidi + f) % 12 + 12) % 12;
      if (allowedChromas.has(pc)) {
        frets.push(f);
      }
    }
    return frets;
  });

  const scored: { voicing: ChordVoicing; score: number }[] = [];
  const seenKeys = new Set<string>();

  for (let windowStart = 1; windowStart <= 11; windowStart++) {
    const windowEnd = windowStart + 3;
    const windowOptions = candidatesPerString.map((frets) =>
      frets.filter((f) => f === -1 || f === 0 || (f >= windowStart && f <= windowEnd))
    );

    const current = new Array<number>(6).fill(-1);

    const search = (strIdx: number, soundingCount: number, frettedCount: number) => {
      if (scored.length >= 60) return;
      if (strIdx === 6) {
        if (soundingCount < 4) return;

        // Check required chord tones & bass note
        const present = new Set<number>();
        let lowestMidi = 999;
        let lowestChroma = -1;
        let hasInternalMute = false;
        let firstSound = -1;
        let lastSound = -1;

        for (let i = 0; i < 6; i++) {
          const f = current[i];
          if (f >= 0) {
            if (firstSound === -1) firstSound = i;
            lastSound = i;
            const midi = openMidis[i] + f;
            const pc = ((midi % 12) + 12) % 12;
            present.add(pc);
            if (midi < lowestMidi) {
              lowestMidi = midi;
              lowestChroma = pc;
            }
          }
        }

        for (let i = firstSound; i <= lastSound; i++) {
          if (current[i] === -1) {
            hasInternalMute = true;
            break;
          }
        }

        for (const req of requiredChromas) {
          if (!present.has(req)) return;
        }

        const frettedVals = current.filter((f) => f > 0);
        const minF = frettedVals.length > 0 ? Math.min(...frettedVals) : 1;
        const maxF = frettedVals.length > 0 ? Math.max(...frettedVals) : 1;
        if (maxF - minF > 3) return;

        const baseFret = frettedVals.some((f) => f === 0) && maxF <= 4 ? 1 : minF;
        const relFrets = current.map((f) => {
          if (f <= 0) return f;
          return baseFret > 1 ? f - baseFret + 1 : f;
        });

        const key = `${baseFret}:${relFrets.join(',')}`;
        if (seenKeys.has(key)) return;
        seenKeys.add(key);

        let score = soundingCount * 10 - frettedCount * 1.5;
        if (lowestChroma === rootChroma) score += 25;
        if (!hasInternalMute) score += 12;
        if (present.size >= allowedChromas.size) score += 15;
        score -= baseFret * 0.5;

        const fingers = relFrets.map((f) => (f > 0 ? Math.min(4, f) : 0));
        scored.push({
          score,
          voicing: {
            frets: relFrets,
            fingers,
            baseFret,
            barres: [],
            label: baseFret === 1 && current.some((f) => f === 0) ? 'Alt Open' : `Alt ${baseFret}fr`
          }
        });
        return;
      }

      const opts = windowOptions[strIdx];
      // Limit branching per string so solver stays sub-5ms
      for (const f of opts.slice(0, 4)) {
        current[strIdx] = f;
        const nextSound = soundingCount + (f >= 0 ? 1 : 0);
        const nextFretted = frettedCount + (f > 0 ? 1 : 0);
        if (nextSound + (5 - strIdx) >= 4) {
          search(strIdx + 1, nextSound, nextFretted);
        }
      }
    };

    search(0, 0, 0);
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults).map((s) => s.voicing);
}

/**
 * Returns playable voicings for any chord symbol in the active tuning.
 */
export function getVoicingsForTuning(
  symbol: string,
  tuning: string[],
  tuningPreset: TuningPresetId
): ChordVoicing[] {
  if (tuningPreset === 'standard' || isStandardTuning(tuning)) {
    const dbVoicings = lookupChordVoicings(symbol);
    const isEmptyPlaceholder =
      dbVoicings.length === 1 && dbVoicings[0].frets.every((f) => f === -1);
    if (!isEmptyPlaceholder && dbVoicings.length > 0) {
      return dbVoicings;
    }
  }

  const solved = solveAlternateTuningVoicings(symbol, tuning);
  if (solved.length > 0) return solved;

  return lookupChordVoicings(symbol);
}

/**
 * Transition cost function for Viterbi / Dynamic Programming Auto-Voice Leading (TRD Section 3.2.C):
 * C(A, B) = w1 * |avgFret(A) - avgFret(B)| + w2 * maxJump(A, B) - w3 * commonToneCount(A, B) + w4 * stretchPenalty(B)
 */
export function computeTransitionCost(
  a: ChordVoicing,
  b: ChordVoicing,
  tuning: string[]
): number {
  const statsA = getVoicingStats(a);
  const statsB = getVoicingStats(b);

  const avgFretDiff = Math.abs(statsA.avgFret - statsB.avgFret);
  const maxJump = Math.max(
    Math.abs(statsA.minFret - statsB.minFret),
    Math.abs(statsA.maxFret - statsB.maxFret)
  );

  const pcsA = getVoicingPitchClasses(a, tuning);
  const pcsB = getVoicingPitchClasses(b, tuning);
  let commonTones = 0;
  for (const pc of pcsA) {
    if (pcsB.has(pc)) commonTones++;
  }

  const stretchPenalty = statsB.fretSpan > 3 ? (statsB.fretSpan - 3) * 2.5 : 0;

  return 1.4 * avgFretDiff + 0.8 * maxJump - 2.0 * commonTones + 0.6 * stretchPenalty;
}

function positionScore(voicing: ChordVoicing, mode: VoiceLeadingMode): number {
  const { avgFret, fretSpan } = getVoicingStats(voicing);
  const stretch = fretSpan > 3 ? (fretSpan - 3) * 4 : 0;

  if (mode === 'open') {
    return Math.abs(avgFret - 1.8) + stretch;
  }
  if (mode === 'mid') {
    return Math.abs(avgFret - 5) + stretch;
  }
  if (mode === 'upper') {
    return Math.abs(avgFret - 9.5) + stretch;
  }
  return stretch;
}

/**
 * Optimizes voicing selections across all unpinned chords in a chart using
 * either position-zone preference or Viterbi DP Auto-Voice Leading.
 */
export function applyVoiceLeadingToSections(
  sections: ChartSection[],
  mode: VoiceLeadingMode,
  tuning: string[]
): void {
  const flatCards: ChordCardItem[] = sections.flatMap((s) => s.chords);
  if (flatCards.length === 0) return;

  if (mode !== 'auto') {
    for (const card of flatCards) {
      if (card.pinnedVoicing || card.voicings.length === 0) continue;
      let bestIdx = 0;
      let bestScore = Infinity;
      card.voicings.forEach((v, idx) => {
        const s = positionScore(v, mode);
        if (s < bestScore) {
          bestScore = s;
          bestIdx = idx;
        }
      });
      card.voicingIndex = bestIdx;
      card.voicing = card.voicings[bestIdx];
    }
    return;
  }

  // Viterbi dynamic programming pass for Auto Voice-Lead
  const n = flatCards.length;
  const dp: number[][] = [];
  const back: number[][] = [];

  for (let i = 0; i < n; i++) {
    const card = flatCards[i];
    const m = Math.max(1, card.voicings.length);
    dp.push(new Array<number>(m).fill(Infinity));
    back.push(new Array<number>(m).fill(0));

    const allowedIndices = card.pinnedVoicing
      ? [card.voicingIndex]
      : Array.from({ length: m }, (_, idx) => idx);

    if (i === 0) {
      for (const j of allowedIndices) {
        const v = card.voicings[j] ?? card.voicing;
        dp[0][j] = getVoicingStats(v).fretSpan * 0.4;
      }
      continue;
    }

    const prevCard = flatCards[i - 1];
    const prevAllowed = prevCard.pinnedVoicing
      ? [prevCard.voicingIndex]
      : Array.from({ length: Math.max(1, prevCard.voicings.length) }, (_, idx) => idx);

    for (const j of allowedIndices) {
      const currV = card.voicings[j] ?? card.voicing;
      for (const k of prevAllowed) {
        const prevV = prevCard.voicings[k] ?? prevCard.voicing;
        const cost = dp[i - 1][k] + computeTransitionCost(prevV, currV, tuning);
        if (cost < dp[i][j]) {
          dp[i][j] = cost;
          back[i][j] = k;
        }
      }
    }
  }

  // Backtrack optimal path
  let bestLast = 0;
  let minFinal = Infinity;
  for (let j = 0; j < dp[n - 1].length; j++) {
    if (dp[n - 1][j] < minFinal) {
      minFinal = dp[n - 1][j];
      bestLast = j;
    }
  }

  const chosen = new Array<number>(n).fill(0);
  chosen[n - 1] = bestLast;
  for (let i = n - 1; i > 0; i--) {
    chosen[i - 1] = back[i][chosen[i]];
  }

  for (let i = 0; i < n; i++) {
    const card = flatCards[i];
    if (!card.pinnedVoicing && card.voicings[chosen[i]]) {
      card.voicingIndex = chosen[i];
      card.voicing = card.voicings[chosen[i]];
    }
  }
}

/**
 * Re-labels a physical chord shape when switching tunings in Keep Shapes mode (FR-9).
 */
export function relabelVoicingSymbol(
  voicing: ChordVoicing,
  tuning: string[],
  fallbackSymbol: string
): string {
  const midis = getVoicingMidiNotes(voicing, tuning).sort((a, b) => a - b);
  if (midis.length < 3) return fallbackSymbol;

  const noteNames = midis.map((m) => Note.pitchClass(Note.fromMidi(m)));
  const uniqueNames = Array.from(new Set(noteNames));
  const detected = Chord.detect(uniqueNames);
  return detected[0] ?? fallbackSymbol;
}

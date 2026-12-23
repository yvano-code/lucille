import { Chord, Note } from 'tonal';

export type InstrumentProfileId = 'guitar_6' | 'classical' | 'bass_4' | 'bass_5';

export interface InstrumentProfile {
  id: InstrumentProfileId;
  label: string;
  minFreqHz: number;
  maxFreqHz: number;
  highPassHz: number;
  lowPassHz: number;
  fftSize: number;
  defaultRmsGateDb: number;
  defaultStrings: string[];
}

export const INSTRUMENT_PROFILES: InstrumentProfile[] = [
  {
    id: 'guitar_6',
    label: 'Guitar (6-String)',
    minFreqHz: 65,
    maxFreqHz: 1200,
    highPassHz: 60,
    lowPassHz: 1400,
    fftSize: 4096,
    defaultRmsGateDb: -48,
    defaultStrings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
  },
  {
    id: 'classical',
    label: 'Classical (Nylon)',
    minFreqHz: 70,
    maxFreqHz: 1100,
    highPassHz: 65,
    lowPassHz: 1200,
    fftSize: 4096,
    defaultRmsGateDb: -52,
    defaultStrings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
  },
  {
    id: 'bass_4',
    label: 'Bass (4-String)',
    minFreqHz: 32,
    maxFreqHz: 420,
    highPassHz: 25,
    lowPassHz: 500,
    fftSize: 8192,
    defaultRmsGateDb: -46,
    defaultStrings: ['E1', 'A1', 'D2', 'G2']
  },
  {
    id: 'bass_5',
    label: 'Bass (5-String)',
    minFreqHz: 26,
    maxFreqHz: 420,
    highPassHz: 22,
    lowPassHz: 500,
    fftSize: 8192,
    defaultRmsGateDb: -46,
    defaultStrings: ['B0', 'E1', 'A1', 'D2', 'G2']
  }
];

export interface PitchDetectionResult {
  frequencyHz: number | null;
  clarity: number;
  rmsDb: number;
  peakDb: number;
}

export function freqToMidi(freqHz: number, a4Hz = 440): number {
  return 69 + 12 * Math.log2(freqHz / a4Hz);
}

export function midiToFreq(midi: number, a4Hz = 440): number {
  return a4Hz * Math.pow(2, (midi - 69) / 12);
}

export function centsBetween(freqHz: number, targetFreqHz: number): number {
  return 1200 * Math.log2(freqHz / targetFreqHz);
}

export function noteLabelToTarget(
  noteLabel: string,
  a4Hz = 440
): { label: string; midi: number; freqHz: number } {
  const midi = Note.midi(noteLabel) ?? 64;
  return {
    label: noteLabel,
    midi,
    freqHz: midiToFreq(midi, a4Hz)
  };
}

export function computeBufferLevels(buffer: Float32Array): { rmsDb: number; peakDb: number } {
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = Math.abs(buffer[i]);
    if (v > peak) peak = v;
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, buffer.length));
  const rmsDb = rms > 1e-6 ? 20 * Math.log10(rms) : -120;
  const peakDb = peak > 1e-6 ? 20 * Math.log10(peak) : -120;
  return { rmsDb, peakDb };
}

/**
 * YIN-style normalized difference pitch detector with parabolic interpolation
 * for sub-cent fundamental frequency accuracy (TRD Section 3.8.2).
 */
export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  options?: {
    minFreqHz?: number;
    maxFreqHz?: number;
    rmsGateDb?: number;
    threshold?: number;
  }
): PitchDetectionResult {
  const { rmsDb, peakDb } = computeBufferLevels(buffer);
  const rmsGateDb = options?.rmsGateDb ?? -50;
  if (rmsDb < rmsGateDb) {
    return { frequencyHz: null, clarity: 0, rmsDb, peakDb };
  }

  const minFreq = options?.minFreqHz ?? 30;
  const maxFreq = options?.maxFreqHz ?? 1200;
  const yinThreshold = options?.threshold ?? 0.16;

  const halfLen = Math.floor(buffer.length / 2);
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(halfLen - 1, Math.ceil(sampleRate / minFreq));
  if (maxLag <= minLag + 2) {
    return { frequencyHz: null, clarity: 0, rmsDb, peakDb };
  }

  const diff = new Float32Array(maxLag + 1);
  for (let tau = minLag; tau <= maxLag; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const d = buffer[i] - buffer[i + tau];
      sum += d * d;
    }
    diff[tau] = sum;
  }

  // Cumulative mean normalized difference (CMND)
  const cmnd = new Float32Array(maxLag + 1);
  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    runningSum += diff[tau];
    cmnd[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  let bestTau = -1;
  for (let tau = minLag; tau < maxLag; tau++) {
    if (cmnd[tau] < yinThreshold) {
      while (tau + 1 <= maxLag && cmnd[tau + 1] < cmnd[tau]) {
        tau++;
      }
      bestTau = tau;
      break;
    }
  }

  if (bestTau === -1) {
    // Fallback to global minimum if clarity is decent
    let minVal = 1;
    for (let tau = minLag; tau <= maxLag; tau++) {
      if (cmnd[tau] < minVal) {
        minVal = cmnd[tau];
        bestTau = tau;
      }
    }
    if (minVal > 0.35 || bestTau <= 0) {
      return { frequencyHz: null, clarity: 0, rmsDb, peakDb };
    }
  }

  // Parabolic interpolation around bestTau
  let refinedTau = bestTau;
  if (bestTau > minLag && bestTau < maxLag) {
    const s0 = cmnd[bestTau - 1];
    const s1 = cmnd[bestTau];
    const s2 = cmnd[bestTau + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-9) {
      refinedTau = bestTau + (s2 - s0) / denom;
    }
  }

  const frequencyHz = sampleRate / refinedTau;
  const clarity = Math.max(0, Math.min(1, 1 - cmnd[bestTau]));
  return { frequencyHz, clarity, rmsDb, peakDb };
}

export interface ChordDetectionResult {
  chordSymbol: string | null;
  detectedNotes: string[];
  alternatives: string[];
  confidence: number;
  rmsDb: number;
}

const PITCH_CLASS_LABELS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const GUITAR_CHORD_TEMPLATES: { suffix: string; intervals: number[]; weight: number }[] = [
  { suffix: '', intervals: [0, 4, 7], weight: 1.08 },
  { suffix: 'm', intervals: [0, 3, 7], weight: 1.08 },
  { suffix: '7', intervals: [0, 4, 7, 10], weight: 1.06 },
  { suffix: 'm7', intervals: [0, 3, 7, 10], weight: 1.06 },
  { suffix: 'maj7', intervals: [0, 4, 7, 11], weight: 1.05 },
  { suffix: 'm7b5', intervals: [0, 3, 6, 10], weight: 1.0 },
  { suffix: 'dim7', intervals: [0, 3, 6, 9], weight: 0.98 },
  { suffix: 'dim', intervals: [0, 3, 6], weight: 0.95 },
  { suffix: 'sus4', intervals: [0, 5, 7], weight: 0.97 },
  { suffix: 'sus2', intervals: [0, 2, 7], weight: 0.95 },
  { suffix: '6', intervals: [0, 4, 7, 9], weight: 0.94 },
  { suffix: 'm6', intervals: [0, 3, 7, 9], weight: 0.94 },
  { suffix: 'add9', intervals: [0, 4, 7, 2], weight: 0.92 },
  { suffix: '9', intervals: [0, 4, 7, 10, 2], weight: 0.92 },
  { suffix: '5', intervals: [0, 7], weight: 0.8 }
];

function goertzelMagnitudeSq(
  windowed: Float32Array,
  targetFreqHz: number,
  sampleRate: number
): number {
  const n = windowed.length;
  const omega = (2 * Math.PI * targetFreqHz) / sampleRate;
  const coeff = 2 * Math.cos(omega);
  let q1 = 0;
  let q2 = 0;
  for (let i = 0; i < n; i++) {
    const q0 = coeff * q1 - q2 + windowed[i];
    q2 = q1;
    q1 = q0;
  }
  const power = q1 * q1 + q2 * q2 - coeff * q1 * q2;
  return Math.max(0, power) / (n * n);
}

function normalizeDetectedSymbol(sym: string): string {
  return sym.replace(/M(?=$|\/)/, '').replace(/maj$/, '');
}

/**
 * Polyphonic real-time chord recognizer using Hann-windowed Goertzel pitch-class
 * analysis (E2..C6) with harmonic overtone suppression and template + tonal scoring.
 */
export function detectChordFromTimeDomain(
  buffer: Float32Array,
  sampleRate: number,
  options?: { a4Hz?: number; rmsGateDb?: number }
): ChordDetectionResult {
  const { rmsDb } = computeBufferLevels(buffer);
  const rmsGateDb = options?.rmsGateDb ?? -50;
  if (rmsDb < rmsGateDb || buffer.length < 512) {
    return { chordSymbol: null, detectedNotes: [], alternatives: [], confidence: 0, rmsDb };
  }

  const a4Hz = options?.a4Hz ?? 440;
  const n = buffer.length;
  const windowed = new Float32Array(n);
  const alpha = 0.25;
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    const w =
      x < alpha / 2
        ? 0.5 * (1 - Math.cos((2 * Math.PI * x) / alpha))
        : x > 1 - alpha / 2
          ? 0.5 * (1 - Math.cos((2 * Math.PI * (1 - x)) / alpha))
          : 1;
    windowed[i] = buffer[i] * w;
  }

  const minMidi = 40; // E2
  const maxMidi = 84; // C6
  const midiEnergy = new Float64Array(maxMidi + 1);
  for (let midi = minMidi; midi <= maxMidi; midi++) {
    const freq = midiToFreq(midi, a4Hz);
    midiEnergy[midi] = Math.sqrt(goertzelMagnitudeSq(windowed, freq, sampleRate));
  }

  // Suppress 2nd harmonic (octave) and 3rd harmonic (octave + 5th) bleed from lower fundamentals
  const deharmonic = new Float64Array(maxMidi + 1);
  for (let midi = minMidi; midi <= maxMidi; midi++) {
    let e = midiEnergy[midi];
    if (midi - 12 >= minMidi) e -= 0.42 * midiEnergy[midi - 12];
    if (midi - 19 >= minMidi) e -= 0.26 * midiEnergy[midi - 19];
    deharmonic[midi] = Math.max(0, e);
  }

  // Semitone spectral peak picking (prevents window main-lobe leakage into ±1 semitone neighbors)
  const cleanEnergy = new Float64Array(maxMidi + 1);
  for (let midi = minMidi; midi <= maxMidi; midi++) {
    const prev = midi > minMidi ? deharmonic[midi - 1] : 0;
    const next = midi < maxMidi ? deharmonic[midi + 1] : 0;
    const cur = deharmonic[midi];
    cleanEnergy[midi] = cur >= prev && cur >= next ? cur : 0;
  }

  const chroma = new Float64Array(12);
  const bassChroma = new Float64Array(12);
  let maxChroma = 0;
  let totalChroma = 0;

  for (let midi = minMidi; midi <= maxMidi; midi++) {
    const pc = ((midi % 12) + 12) % 12;
    const e = cleanEnergy[midi];
    chroma[pc] += e;
    if (midi <= 60) {
      bassChroma[pc] += e;
    }
  }

  for (let pc = 0; pc < 12; pc++) {
    if (chroma[pc] > maxChroma) maxChroma = chroma[pc];
    totalChroma += chroma[pc];
  }

  if (maxChroma <= 1e-5 || totalChroma <= 1e-5) {
    return { chordSymbol: null, detectedNotes: [], alternatives: [], confidence: 0, rmsDb };
  }

  const activePcs = Array.from({ length: 12 }, (_, pc) => ({
    pc,
    energy: chroma[pc],
    bass: bassChroma[pc]
  }))
    .filter((item) => item.energy >= maxChroma * 0.34)
    .sort((a, b) => b.energy - a.energy)
    .slice(0, 5);

  // Order detected notes with strongest bass pitch first for tonal Chord.detect accuracy
  const bassOrdered = [...activePcs].sort((a, b) => b.bass - a.bass || b.energy - a.energy);
  const detectedNotes = bassOrdered.map((item) => PITCH_CLASS_LABELS[item.pc]);

  if (detectedNotes.length < 2) {
    return {
      chordSymbol: null,
      detectedNotes,
      alternatives: [],
      confidence: 0,
      rmsDb
    };
  }

  const normChroma = chroma.map((v) => v / maxChroma);
  const scored: { symbol: string; score: number }[] = [];

  for (let rootPc = 0; rootPc < 12; rootPc++) {
    if (normChroma[rootPc] < 0.3) continue;
    const rootName = PITCH_CLASS_LABELS[rootPc];
    const bassBoost = bassChroma[rootPc] > 0 ? 0.14 * (bassChroma[rootPc] / maxChroma) : 0;

    for (const tpl of GUITAR_CHORD_TEMPLATES) {
      if (tpl.intervals.length === 2 && detectedNotes.length >= 3) continue;
      const inChordSet = new Set(tpl.intervals.map((iv) => (rootPc + iv) % 12));
      let matchSum = 0;
      let missingPenalty = 0;
      for (const iv of tpl.intervals) {
        const pc = (rootPc + iv) % 12;
        if (normChroma[pc] >= 0.25) {
          matchSum += normChroma[pc];
        } else {
          missingPenalty += iv === 7 ? 0.15 : 0.45; // 5ths are commonly omitted on guitar
        }
      }

      let extraPenalty = 0;
      for (let pc = 0; pc < 12; pc++) {
        if (!inChordSet.has(pc) && normChroma[pc] >= 0.35) {
          extraPenalty += normChroma[pc] * 0.55;
        }
      }

      const rawScore =
        ((matchSum - missingPenalty - extraPenalty) / tpl.intervals.length) * tpl.weight +
        bassBoost;
      if (rawScore > 0.35) {
        scored.push({ symbol: `${rootName}${tpl.suffix}`, score: rawScore });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const tonalMatches = Chord.detect(detectedNotes, { assumePerfectFifth: true })
    .map(normalizeDetectedSymbol)
    .filter((s) => !s.includes('/'));

  const mergedCandidates: string[] = [];
  for (const s of scored) {
    if (!mergedCandidates.includes(s.symbol)) mergedCandidates.push(s.symbol);
  }
  for (const t of tonalMatches) {
    if (!mergedCandidates.includes(t)) mergedCandidates.push(t);
  }

  const bestSymbol = mergedCandidates[0] ?? null;
  const bestScore = scored[0]?.score ?? 0.5;
  const confidence = Math.max(0, Math.min(1, bestScore));

  return {
    chordSymbol: bestSymbol,
    detectedNotes,
    alternatives: mergedCandidates.slice(1, 4),
    confidence,
    rmsDb
  };
}

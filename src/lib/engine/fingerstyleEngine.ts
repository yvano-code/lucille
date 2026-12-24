import { Chord, Note } from 'tonal';
import type { ChordCardItem, ChordVoicing, MelodyNoteEvent } from '../types/schema';
import { analyzeRomanNumeral } from './harmonyAnalyzer';
import { suggestScalesForChord } from './theoryEngine';
import { getVoicingMidiNotes } from './voicingEngine';

export type RightHandFinger = 'p' | 'i' | 'm' | 'a';
export type FingerstyleRole = 'bass' | 'harmony' | 'melody';
export type FingerstylePatternId =
  | 'song_auto'
  | 'bossa_clave'
  | 'travis'
  | 'flamenco_rasgueado'
  | 'neo_soul'
  | 'jazz_comp'
  | 'arpeggio';

export interface FingerstylePatternOption {
  id: FingerstylePatternId;
  label: string;
  shortLabel: string;
  description: string;
}

export const FINGERSTYLE_PATTERN_OPTIONS: FingerstylePatternOption[] = [
  {
    id: 'song_auto',
    label: 'Smart Match (Song Feel)',
    shortLabel: 'Smart Match',
    description: 'Adapts accompaniment style to the song genre & meter'
  },
  {
    id: 'bossa_clave',
    label: 'Bossa Clave',
    shortLabel: 'Bossa Clave',
    description: 'Syncopated thumb bass + Brazilian clave chord stabs'
  },
  {
    id: 'travis',
    label: 'Travis Alternation',
    shortLabel: 'Travis',
    description: 'Steady alternating thumb bass with melodic treble syncopation'
  },
  {
    id: 'flamenco_rasgueado',
    label: 'Flamenco / Spanish',
    shortLabel: 'Flamenco',
    description: 'Rolling rasgueado flourishes & resonant Spanish cadences'
  },
  {
    id: 'neo_soul',
    label: 'Neo-Soul Pluck',
    shortLabel: 'Neo-Soul',
    description: 'Pocket bass with warm beat 2 & 4 double-stop chord stabs'
  },
  {
    id: 'jazz_comp',
    label: 'Jazz Chord-Melody',
    shortLabel: 'Jazz Comp',
    description: 'Alternating bass under Charleston anticipation comping'
  },
  {
    id: 'arpeggio',
    label: 'Classic Arpeggio',
    shortLabel: 'Arpeggio',
    description: 'Rolling p-i-m-a accompaniment beneath the melody'
  }
];

export function resolveFingerstylePattern(
  patternId: FingerstylePatternId | undefined,
  hints?: {
    title?: string;
    compasId?: string;
    keyLabel?: string;
    timeSignature?: string;
  }
): Exclude<FingerstylePatternId, 'song_auto'> {
  if (patternId && patternId !== 'song_auto') return patternId;
  if (hints?.compasId === 'flamenco_12') return 'flamenco_rasgueado';
  const text = `${hints?.title ?? ''} ${hints?.keyLabel ?? ''}`.toLowerCase();
  if (/bossa|ipanema|corcovado|desafinado|chega|samba|wave|mas que nada|orpheus|brazilian/.test(text)) {
    return 'bossa_clave';
  }
  if (/flamenco|spanish|romance|alhambra|malaguena|solea|buleria|farruca|asturias/.test(text)) {
    return 'flamenco_rasgueado';
  }
  if (/lovely|two of us|sunny|soul|neo/.test(text)) {
    return 'neo_soul';
  }
  if (/misty|autumn|fly me|moon river|georgia|stella|blue in green|jazz/.test(text)) {
    return 'jazz_comp';
  }
  if (hints?.timeSignature === '3/4' || hints?.timeSignature === '6/8') {
    return 'arpeggio';
  }
  return 'travis';
}

export interface FingerstylePluck {
  id: string;
  beat: number; // 1-indexed beat within bar (e.g. 1, 1.5, 2, 3, 4)
  durationBeats: number;
  midi: number;
  noteName: string;
  stringIndex: number; // 0 = lowest string (E2), 5 = highest string (E4)
  fret: number; // absolute fret >= 0
  rhFinger: RightHandFinger;
  role: FingerstyleRole;
}

export interface FingerstyleBarArrangement {
  chordId: string;
  symbol: string;
  romanNumeral: string;
  scaleLabel: string;
  keyLabel: string;
  beatsPerBar: number;
  patternId: Exclude<FingerstylePatternId, 'song_auto'>;
  plucks: FingerstylePluck[];
  melodyPlucks: FingerstylePluck[];
  accompanimentPlucks: FingerstylePluck[];
}

interface VoicingStringNote {
  stringIndex: number;
  fret: number;
  midi: number;
  noteName: string;
}

function absoluteFret(relFret: number, baseFret: number): number {
  if (relFret <= 0) return relFret;
  return baseFret > 1 ? relFret + baseFret - 1 : relFret;
}

function extractVoicingNotes(voicing: ChordVoicing, tuning: string[]): VoicingStringNote[] {
  const result: VoicingStringNote[] = [];
  for (let s = 0; s < voicing.frets.length && s < tuning.length; s++) {
    const rel = voicing.frets[s];
    if (rel < 0) continue;
    const openMidi = Note.midi(tuning[s]);
    if (openMidi === null) continue;
    const fret = absoluteFret(rel, voicing.baseFret);
    const midi = openMidi + fret;
    result.push({
      stringIndex: s,
      fret,
      midi,
      noteName: Note.fromMidi(midi)
    });
  }
  return result;
}

function getAnchorFret(voicingNotes: VoicingStringNote[], baseFret: number): number {
  const fretted = voicingNotes.filter((n) => n.fret > 0).map((n) => n.fret);
  if (fretted.length > 0) {
    return Math.round(fretted.reduce((a, b) => a + b, 0) / fretted.length);
  }
  return Math.max(1, baseFret);
}

/**
 * Find the most playable guitar string/fret near the active chord grip for a target melody MIDI.
 */
function mapMelodyMidiToGuitar(
  targetMidi: number,
  openMidis: number[],
  anchorFret: number,
  avoidStrings: Set<number>
): { stringIndex: number; fret: number; midi: number } {
  let best: { stringIndex: number; fret: number; midi: number; cost: number } | null = null;
  const octaveShifts = [0, 12, -12];

  for (const shift of octaveShifts) {
    const candidateMidi = targetMidi + shift;
    for (let s = openMidis.length - 1; s >= 1; s--) {
      const fret = candidateMidi - openMidis[s];
      if (fret < 0 || fret > 15) continue;

      let cost = 0;
      if (shift !== 0) cost += 26;
      // Prefer top 3 treble strings so the melody rings clearly above accompaniment
      if (s === 5) cost += 0;
      else if (s === 4) cost += 2;
      else if (s === 3) cost += 5;
      else cost += 11;

      if (avoidStrings.has(s)) cost += 18;

      if (fret === 0) {
        cost += anchorFret <= 4 ? 1.5 : 5;
      } else {
        const dist = Math.abs(fret - anchorFret);
        cost += dist * 1.8;
        if (fret > anchorFret + 4 || fret < anchorFret - 3) {
          cost += 9;
        }
      }

      if (!best || cost < best.cost) {
        best = { stringIndex: s, fret, midi: candidateMidi, cost };
      }
    }
  }

  if (best) {
    return { stringIndex: best.stringIndex, fret: best.fret, midi: best.midi };
  }

  const fallbackString = openMidis.length - 1;
  const fallbackFret = Math.max(0, Math.min(15, targetMidi - openMidis[fallbackString]));
  return {
    stringIndex: fallbackString,
    fret: fallbackFret,
    midi: openMidis[fallbackString] + fallbackFret
  };
}

function fingerForMelodyString(stringIndex: number): RightHandFinger {
  if (stringIndex >= 5) return 'a';
  if (stringIndex === 4) return 'm';
  if (stringIndex >= 2) return 'i';
  return 'p';
}

function synthesizeFallbackMelody(
  chord: ChordCardItem,
  voicingNotes: VoicingStringNote[],
  beatsPerBar: number
): MelodyNoteEvent[] {
  const info = Chord.get(chord.symbol.split('/')[0]);
  const topVoicing = voicingNotes[voicingNotes.length - 1];
  const anchorMidi = topVoicing?.midi ?? 64;

  const toneNames = info.notes.length > 0 ? info.notes : ['E', 'G', 'B'];
  const thirdName = toneNames[1] ?? toneNames[0];
  const fifthOrSeventh = toneNames[3] ?? toneNames[2] ?? toneNames[0];

  const toTrebleMidi = (name: string, nearMidi: number): number => {
    const base = Note.midi(`${name}4`) ?? nearMidi;
    let m = base;
    while (m < nearMidi - 5) m += 12;
    while (m > nearMidi + 7) m -= 12;
    while (m < 57) m += 12;
    while (m > 79) m -= 12;
    return m;
  };

  const m1 = anchorMidi;
  const m2 = toTrebleMidi(thirdName, anchorMidi);
  const m3 = toTrebleMidi(fifthOrSeventh, anchorMidi);

  if (beatsPerBar === 3) {
    return [
      { note: Note.fromMidi(m1), beat: 1, durationBeats: 1 },
      { note: Note.fromMidi(m2), beat: 2, durationBeats: 1 },
      { note: Note.fromMidi(m3), beat: 3, durationBeats: 1 }
    ];
  }

  return [
    { note: Note.fromMidi(m1), beat: 1, durationBeats: 1.5 },
    { note: Note.fromMidi(m2), beat: 2.5, durationBeats: 1 },
    { note: Note.fromMidi(m3), beat: 3.5, durationBeats: 1 }
  ];
}

/**
 * Build a complete playable fingerstyle chord-melody bar arrangement for a chord card,
 * including key/scale context, thumb bass, inner arpeggio, and fretted melody notation.
 */
export function buildFingerstyleBar(
  chord: ChordCardItem,
  tuning: string[],
  options?: {
    keyLabel?: string;
    keyCenter?: string;
    beatsPerBar?: number;
    pattern?: FingerstylePatternId;
    title?: string;
    compasId?: string;
    timeSignature?: string;
  }
): FingerstyleBarArrangement {
  const beatsPerBar = Math.max(2, Math.min(12, options?.beatsPerBar ?? 4));
  const resolvedPattern = resolveFingerstylePattern(options?.pattern, {
    title: options?.title,
    compasId: options?.compasId,
    keyLabel: options?.keyLabel,
    timeSignature: options?.timeSignature
  });
  const keyCenter = options?.keyCenter || options?.keyLabel?.split(/\s+/)[0] || 'C';
  const keyLabel = options?.keyLabel || `${keyCenter} major`;
  const openMidis = tuning.map((t) => Note.midi(t) ?? 40);

  const analysis = analyzeRomanNumeral(chord.symbol, keyCenter);
  const romanNumeral = chord.romanNumeral || analysis.romanNumeral || '';
  const scaleMatches = suggestScalesForChord(chord.symbol, keyCenter);
  const topScale = scaleMatches[0];
  const scaleLabel = topScale ? `${topScale.root} ${topScale.scale.name}` : keyLabel;

  const voicingNotes = extractVoicingNotes(chord.voicing, tuning);
  const anchorFret = getAnchorFret(voicingNotes, chord.voicing.baseFret);

  // 1. Melody events (authored song melody or synthesized chord-melody line)
  const rawMelody =
    chord.melodyNotes && chord.melodyNotes.length > 0
      ? chord.melodyNotes
      : synthesizeFallbackMelody(chord, voicingNotes, beatsPerBar);

  const melodyByBeat = new Map<number, Set<number>>();
  const melodyPlucks: FingerstylePluck[] = rawMelody.map((ev, idx) => {
    const rawMidi = Note.midi(ev.note) ?? getVoicingMidiNotes(chord.voicing, tuning).at(-1) ?? 64;
    const beatKey = Math.round(ev.beat * 4) / 4;
    const avoid = melodyByBeat.get(beatKey) ?? new Set<number>();
    const mapped = mapMelodyMidiToGuitar(rawMidi, openMidis, anchorFret, avoid);
    avoid.add(mapped.stringIndex);
    melodyByBeat.set(beatKey, avoid);

    return {
      id: `${chord.id}-mel-${idx}`,
      beat: Math.max(1, Math.min(beatsPerBar + 0.5, ev.beat)),
      durationBeats: ev.durationBeats ?? 1,
      midi: mapped.midi,
      noteName: Note.fromMidi(mapped.midi),
      stringIndex: mapped.stringIndex,
      fret: mapped.fret,
      rhFinger: fingerForMelodyString(mapped.stringIndex),
      role: 'melody'
    };
  });

  // 2. Thumb bass + rhythmic pattern accompaniment from the chord voicing
  const accompanimentPlucks: FingerstylePluck[] = [];
  const bassNote = voicingNotes[0];
  const altBassNote =
    voicingNotes.find((n, idx) => idx > 0 && n.stringIndex <= 2) ?? voicingNotes[1] ?? bassNote;
  const innerCandidates = voicingNotes.filter(
    (n) => n.stringIndex !== bassNote?.stringIndex
  );

  const canPlaceOnBeat = (beat: number, stringIndex: number): boolean => {
    const key = Math.round(beat * 4) / 4;
    return !(melodyByBeat.get(key)?.has(stringIndex) ?? false);
  };

  const pushBass = (idSuffix: string, beat: number, durationBeats: number, useAlt = false) => {
    const chosen = useAlt ? altBassNote : bassNote;
    if (!chosen || beat > beatsPerBar + 0.1 || !canPlaceOnBeat(beat, chosen.stringIndex)) return;
    accompanimentPlucks.push({
      id: `${chord.id}-bass-${idSuffix}`,
      beat,
      durationBeats,
      midi: chosen.midi,
      noteName: chosen.noteName,
      stringIndex: chosen.stringIndex,
      fret: chosen.fret,
      rhFinger: 'p',
      role: 'bass'
    });
  };

  const pushInnerBlock = (idSuffix: string, beat: number, durationBeats: number, maxVoices = 2, rollStep = 0) => {
    if (beat > beatsPerBar + 0.1 || innerCandidates.length === 0) return;
    const picked = innerCandidates.slice(0, maxVoices);
    picked.forEach((c, idx) => {
      const targetBeat = beat + idx * rollStep;
      if (!canPlaceOnBeat(targetBeat, c.stringIndex)) return;
      accompanimentPlucks.push({
        id: `${chord.id}-blk-${idSuffix}-${idx}`,
        beat: targetBeat,
        durationBeats,
        midi: c.midi,
        noteName: c.noteName,
        stringIndex: c.stringIndex,
        fret: c.fret,
        rhFinger: c.stringIndex >= 4 ? 'm' : 'i',
        role: 'harmony'
      });
    });
  };

  if (resolvedPattern === 'bossa_clave') {
    pushBass('1', 1, 1.4, false);
    if (beatsPerBar >= 3) pushBass('25', 2.5, 0.7, false);
    if (beatsPerBar >= 4) {
      pushBass('3', 3, 1.2, true);
      pushBass('45', 4.5, 0.5, false);
    }
    pushInnerBlock('1', 1, 0.75, 2, 0.02);
    if (beatsPerBar >= 3) pushInnerBlock('25', 2.5, 0.75, 2, 0.02);
    if (beatsPerBar >= 4) pushInnerBlock('4', 4, 0.75, 2, 0.02);
  } else if (resolvedPattern === 'travis') {
    for (let b = 1; b <= beatsPerBar; b++) {
      pushBass(`t-${b}`, b, 0.95, b % 2 === 0);
    }
    innerCandidates.forEach((c, idx) => {
      const beat = beatsPerBar === 3 ? 1.5 + idx * 0.75 : 1.5 + (idx % 3);
      if (beat <= beatsPerBar + 0.1 && canPlaceOnBeat(beat, c.stringIndex)) {
        accompanimentPlucks.push({
          id: `${chord.id}-trav-${idx}`,
          beat,
          durationBeats: 0.7,
          midi: c.midi,
          noteName: c.noteName,
          stringIndex: c.stringIndex,
          fret: c.fret,
          rhFinger: c.stringIndex >= 4 ? 'm' : 'i',
          role: 'harmony'
        });
      }
    });
  } else if (resolvedPattern === 'flamenco_rasgueado') {
    pushBass('fl-1', 1, 1.4, false);
    if (beatsPerBar >= 4) pushBass('fl-3', 3, 1.0, true);
    // Rolling rasgueado triad spreads
    pushInnerBlock('fl-fan1', 1.5, 0.65, 3, 0.06);
    if (beatsPerBar >= 3) pushInnerBlock('fl-fan2', 2.5, 0.7, 3, 0.05);
    if (beatsPerBar >= 4) pushInnerBlock('fl-fan3', 3.5, 0.65, 2, 0.05);
  } else if (resolvedPattern === 'neo_soul') {
    pushBass('ns-1', 1, 1.5, false);
    if (beatsPerBar >= 3) pushBass('ns-25', 2.5, 0.85, false);
    if (beatsPerBar >= 4) pushBass('ns-35', 3.5, 0.65, true);
    pushInnerBlock('ns-2', 2, 0.9, 3, 0.03);
    if (beatsPerBar >= 4) pushInnerBlock('ns-4', 4, 0.85, 3, 0.03);
  } else if (resolvedPattern === 'jazz_comp') {
    pushBass('jc-1', 1, 1.75, false);
    if (beatsPerBar >= 4) pushBass('jc-3', 3, 1.5, true);
    // Charleston / upbeat comping stabs
    pushInnerBlock('jc-25', 2.5, 0.65, 2, 0.02);
    if (beatsPerBar >= 4) pushInnerBlock('jc-4', 4, 0.6, 2, 0.02);
  } else {
    // Classic Arpeggio ('arpeggio')
    pushBass('arp-1', 1, Math.min(2, beatsPerBar), false);
    const arpBeats = beatsPerBar === 3 ? [2, 3] : [1.5, 2, 2.5, 3, 3.5];
    if (innerCandidates.length > 0) {
      arpBeats.forEach((b, idx) => {
        const candidate = innerCandidates[idx % innerCandidates.length];
        if (!candidate || !canPlaceOnBeat(b, candidate.stringIndex)) return;
        if (b === 3 && altBassNote && innerCandidates.length > 1 && idx % 2 === 1) {
          pushBass(`arp-alt-${idx}`, b, 1, true);
          return;
        }
        accompanimentPlucks.push({
          id: `${chord.id}-acc-${idx}`,
          beat: b,
          durationBeats: 0.9,
          midi: candidate.midi,
          noteName: candidate.noteName,
          stringIndex: candidate.stringIndex,
          fret: candidate.fret,
          rhFinger: candidate.stringIndex >= 4 ? 'm' : 'i',
          role: 'harmony'
        });
      });
    }
  }

  const plucks = [...accompanimentPlucks, ...melodyPlucks].sort(
    (a, b) => a.beat - b.beat || (a.role === 'melody' ? 1 : -1)
  );

  return {
    chordId: chord.id,
    symbol: chord.symbol,
    romanNumeral,
    scaleLabel,
    keyLabel,
    beatsPerBar,
    patternId: resolvedPattern,
    plucks,
    melodyPlucks,
    accompanimentPlucks
  };
}

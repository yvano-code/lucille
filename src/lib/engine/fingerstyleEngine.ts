import { Chord, Note } from 'tonal';
import type { ChordCardItem, ChordVoicing, MelodyNoteEvent } from '../types/schema';
import { analyzeRomanNumeral } from './harmonyAnalyzer';
import { suggestScalesForChord } from './theoryEngine';
import { getVoicingMidiNotes } from './voicingEngine';

export type RightHandFinger = 'p' | 'i' | 'm' | 'a';
export type FingerstyleRole = 'bass' | 'harmony' | 'melody';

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
  }
): FingerstyleBarArrangement {
  const beatsPerBar = Math.max(2, Math.min(12, options?.beatsPerBar ?? 4));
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

  // 2. Thumb bass + fingerstyle inner accompaniment from the chord voicing
  const accompanimentPlucks: FingerstylePluck[] = [];
  const bassNote = voicingNotes[0];
  const beat1Used = melodyByBeat.get(1) ?? new Set<number>();

  if (bassNote && !beat1Used.has(bassNote.stringIndex)) {
    accompanimentPlucks.push({
      id: `${chord.id}-bass-1`,
      beat: 1,
      durationBeats: Math.min(2, beatsPerBar),
      midi: bassNote.midi,
      noteName: bassNote.noteName,
      stringIndex: bassNote.stringIndex,
      fret: bassNote.fret,
      rhFinger: 'p',
      role: 'bass'
    });
  }

  // Pick 2 inner accompaniment strings (distinct from bass & beat-1 melody)
  const innerCandidates = voicingNotes.filter(
    (n) => n.stringIndex !== bassNote?.stringIndex && !beat1Used.has(n.stringIndex)
  );

  // Add subtle inner fingerstyle pulses where they don't collide with melody beats
  const arpBeats = beatsPerBar === 3 ? [2, 3] : [1.5, 2, 3, 3.5];
  if (innerCandidates.length > 0) {
    arpBeats.forEach((b, idx) => {
      const usedOnBeat = melodyByBeat.get(b) ?? new Set<number>();
      const candidate = innerCandidates[idx % innerCandidates.length];
      if (!candidate || usedOnBeat.has(candidate.stringIndex)) return;
      // In 4/4 keep accompaniment light on beat 3 if bass alternating is helpful
      if (b === 3 && bassNote && innerCandidates.length > 1 && idx % 2 === 1) {
        const altBass = voicingNotes[1];
        if (altBass && !usedOnBeat.has(altBass.stringIndex) && altBass.stringIndex <= 2) {
          accompanimentPlucks.push({
            id: `${chord.id}-acc-${idx}`,
            beat: b,
            durationBeats: 1,
            midi: altBass.midi,
            noteName: altBass.noteName,
            stringIndex: altBass.stringIndex,
            fret: altBass.fret,
            rhFinger: 'p',
            role: 'bass'
          });
          return;
        }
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
    plucks,
    melodyPlucks,
    accompanimentPlucks
  };
}

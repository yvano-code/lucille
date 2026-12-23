import { describe, expect, it } from 'vitest';
import { parseChordTranscript } from '../chordParser';
import {
  buildBarryHarrisTable,
  getScaleNotes,
  mapScaleToFretboard,
  SCALE_CATALOG,
  suggestScalesForChord,
  type BarryHarrisVariant
} from '../theoryEngine';
import {
  applyVoiceLeadingToSections,
  getVoicingsForTuning,
  relabelVoicingSymbol,
  solveAlternateTuningVoicings
} from '../voicingEngine';
import type { ChartSection, ChordCardItem } from '../../types/schema';

const TWELVE_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

describe('Theory Engine (@lucille/theory-engine)', () => {
  it('produces exact note counts across all 12 keys for all 7 Major modes, 7 Melodic Minor modes, and 4 Barry Harris 8-note scales', () => {
    const majorModes = SCALE_CATALOG.filter((s) => s.family === 'major_mode');
    const melodicModes = SCALE_CATALOG.filter((s) => s.family === 'melodic_minor');
    const bhScales = SCALE_CATALOG.filter((s) => s.family === 'barry_harris');

    expect(majorModes).toHaveLength(7);
    expect(melodicModes).toHaveLength(7);
    expect(bhScales).toHaveLength(4);

    for (const key of TWELVE_KEYS) {
      for (const mode of majorModes) {
        const res = getScaleNotes(key, mode.id);
        expect(res.notes).toHaveLength(7);
      }
      for (const mode of melodicModes) {
        const res = getScaleNotes(key, mode.id);
        expect(res.notes).toHaveLength(7);
      }
      for (const bh of bhScales) {
        const res = getScaleNotes(key, bh.id);
        expect(res.notes).toHaveLength(8);
      }
    }
  });

  it('alternates Tonic and Diminished roles on degrees 1-8 for every Barry Harris system across 12 keys', () => {
    const variants: BarryHarrisVariant[] = ['bh6dim', 'bhm6dim', 'bh7dim', 'bh7b5dim'];

    for (const key of TWELVE_KEYS) {
      for (const variant of variants) {
        const table = buildBarryHarrisTable(key, variant);
        expect(table).toHaveLength(8);
        table.forEach((row, idx) => {
          expect(row.degree).toBe(idx + 1);
          expect(row.role).toBe(idx % 2 === 0 ? 'tonic' : 'diminished');
          expect(row.notes).toHaveLength(4);
        });
      }
    }
  });

  it('maps scales onto fretboard coordinates and computes chord-to-scale suggestions quickly', () => {
    const stdTuning = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    const mapped = mapScaleToFretboard('Bb', 'bh6dim', stdTuning, 'Bbmaj7', 12);
    expect(mapped.notes).toHaveLength(8);
    expect(mapped.fretboardPositions.length).toBeGreaterThan(20);

    const start = performance.now();
    const suggestions = suggestScalesForChord('Cm7', 'Bb');
    const elapsed = performance.now() - start;

    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.some((s) => s.scale.id === 'dorian')).toBe(true);
    expect(elapsed).toBeLessThan(25);
  });
});

describe('Deterministic Chord Parser', () => {
  it('parses barline progressions, section headers, and repeat (%) markers', () => {
    const raw = `
[A Section]
| Cm7 | F7 | Bbmaj7 | % |

[B Section]
| Am7b5 | D7b9 | Gm6 | Gm7 |
`;
    const result = parseChordTranscript(raw);
    expect(result.sections).toHaveLength(2);
    expect(result.sections[0].label).toBe('A Section');
    expect(result.sections[0].chords.map((c) => c.symbol)).toEqual(['Cm7', 'F7', 'Bbmaj7', 'Bbmaj7']);
    expect(result.sections[1].label).toBe('B Section');
    expect(result.sections[1].chords.map((c) => c.symbol)).toEqual(['Am7b5', 'D7b9', 'Gm6', 'Gm7']);
    expect(result.totalChords).toBe(8);
  });

  it('normalizes Unicode chord aliases and preserves lyrics without false-matching English words', () => {
    const raw = `
[Verse]
BbΔ7        Aø7        D7b9
I am waiting for a sign
`;
    const result = parseChordTranscript(raw);
    expect(result.totalChords).toBe(3);
    expect(result.sections[0].chords.map((c) => c.symbol)).toEqual(['Bbmaj7', 'Am7b5', 'D7b9']);
    expect(result.sections[0].chords[0].lyric).toBe('I am waiting for a sign');
  });
});

describe('Voicing Engine & Auto-Voice Leading', () => {
  it('solves playable chord voicings for alternate tunings (Drop D and Open G)', () => {
    const dropD = ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    const openG = ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'];

    const dmDropD = solveAlternateTuningVoicings('Dm7', dropD);
    expect(dmDropD.length).toBeGreaterThan(0);

    const gOpenG = solveAlternateTuningVoicings('G', openG);
    expect(gOpenG.length).toBeGreaterThan(0);
  });

  it('optimizes unpinned voicings via Viterbi DP while respecting pinned cards', () => {
    const stdTuning = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    const symbols = ['Cm7', 'F7', 'Bbmaj7', 'Ebmaj7'];
    const cards: ChordCardItem[] = symbols.map((sym, idx) => {
      const voicings = getVoicingsForTuning(sym, stdTuning, 'standard');
      return {
        id: `c-${idx}`,
        symbol: sym,
        pinnedVoicing: idx === 0,
        voicingIndex: idx === 0 ? 1 : 0,
        voicings,
        voicing: voicings[idx === 0 ? 1 : 0]
      };
    });

    const pinnedBefore = cards[0].voicingIndex;
    const sections: ChartSection[] = [{ id: 's1', label: 'A', chords: cards }];
    applyVoiceLeadingToSections(sections, 'auto', stdTuning);

    expect(cards[0].voicingIndex).toBe(pinnedBefore);
    for (const card of cards) {
      expect(card.voicing).toBe(card.voicings[card.voicingIndex]);
    }
  });

  it('re-labels shapes accurately in Keep Shapes mode when shifting to Eb tuning', () => {
    const ebTuning = ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'];
    // Standard open E major shape (0 2 2 1 0 0) sounds as Eb major (D#M) in Eb tuning
    const relabeled = relabelVoicingSymbol(
      { frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0], baseFret: 1, barres: [] },
      ebTuning,
      'E'
    );
    expect(relabeled === 'Eb' || relabeled === 'D#' || relabeled === 'EbM' || relabeled === 'D#M').toBe(true);
  });
});

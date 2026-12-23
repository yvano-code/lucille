import { describe, expect, it } from 'vitest';
import { QUICK_CHORD_SUGGESTIONS } from '../chordDb';
import { suggestScalesForChord } from '../theoryEngine';
import { applyVoiceLeadingToSections, getVoicingsForTuning } from '../voicingEngine';
import { chartStore } from '../../stores/chartStore.svelte';
import { libraryStore } from '../../stores/libraryStore.svelte';
import type { ChartSection, ChordCardItem } from '../../types/schema';

describe('Phase 5: Performance & Non-Functional Requirements (NFR)', () => {
  it('filters library and chord search well under 16ms', () => {
    const start = performance.now();
    const chordMatches = QUICK_CHORD_SUGGESTIONS.filter((s) =>
      s.toLowerCase().includes('maj7')
    );
    libraryStore.setSearchQuery('jazz');
    const libMatches = libraryStore.filteredProjects;
    libraryStore.setSearchQuery('');
    const elapsed = performance.now() - start;

    expect(chordMatches.length).toBeGreaterThan(0);
    expect(libMatches.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(16);
  });

  it('runs a 32-chord Viterbi voice-leading pass under 50ms', () => {
    const stdTuning = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    const baseProg = ['Cm7', 'F7', 'Bbmaj7', 'Ebmaj7', 'Am7b5', 'D7b9', 'Gm6', 'Gm7'];
    const cards: ChordCardItem[] = [];
    for (let i = 0; i < 32; i++) {
      const symbol = baseProg[i % baseProg.length];
      const voicings = getVoicingsForTuning(symbol, stdTuning, 'standard');
      cards.push({
        id: `bench-${i}`,
        symbol,
        pinnedVoicing: false,
        voicingIndex: 0,
        voicings,
        voicing: voicings[0]
      });
    }
    const sections: ChartSection[] = [{ id: 'sec-bench', label: '32-Bar', chords: cards }];

    const start = performance.now();
    applyVoiceLeadingToSections(sections, 'auto', stdTuning);
    const elapsed = performance.now() - start;

    expect(cards).toHaveLength(32);
    expect(elapsed).toBeLessThan(50);
  });

  it('computes memoized chord-to-scale suggestions under 2ms', () => {
    // Prime memo cache
    suggestScalesForChord('G7alt', 'C');

    const start = performance.now();
    const result = suggestScalesForChord('G7alt', 'C');
    const elapsed = performance.now() - start;

    expect(result.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(2);
  });
});

describe('Phase 5: Editing, Undo/Redo, Duplicate & Reorder', () => {
  it('supports undo, redo, duplicateChord, and reorderChord deterministically', () => {
    const initialCount = chartStore.totalChords;
    const firstId = chartStore.allChords[0].id;
    const secondId = chartStore.allChords[1].id;
    const firstSectionId = chartStore.project.sections[0].id;

    chartStore.duplicateChord(firstId);
    expect(chartStore.totalChords).toBe(initialCount + 1);
    expect(chartStore.canUndo).toBe(true);

    chartStore.undo();
    expect(chartStore.totalChords).toBe(initialCount);
    expect(chartStore.canRedo).toBe(true);

    chartStore.redo();
    expect(chartStore.totalChords).toBe(initialCount + 1);

    chartStore.undo();
    expect(chartStore.project.sections[0].chords[0].id).toBe(firstId);

    chartStore.reorderChord(firstSectionId, firstId, secondId);
    expect(chartStore.project.sections[0].chords[1].id).toBe(firstId);

    chartStore.undo();
    expect(chartStore.project.sections[0].chords[0].id).toBe(firstId);
  });
});

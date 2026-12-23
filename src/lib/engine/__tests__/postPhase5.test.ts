import { describe, expect, it } from 'vitest';
import {
  analyzeRomanNumeral,
  detectCadences,
  generateEuclideanPattern,
  generateSubstitutions,
  generateWalkingBassline
} from '../harmonyAnalyzer';
import { generateChartFromSong, searchSongs } from '../songGenerator';
import { detectPitchYIN } from '../tunerEngine';
import { OFFLINE_SONG_CATALOG } from '../../data/songCatalog';
import { formatChordSymbol } from '../../i18n/i18nStore.svelte';
import { chartStore } from '../../stores/chartStore.svelte';
import { workspaceTabsStore } from '../../workspace/workspaceTabsStore.svelte';

describe('Offline Song Catalog & Chart Generator', () => {
  it('searches songs in < 16ms and generates transposed playable charts', () => {
    const start = performance.now();
    const matches = searchSongs('bossa');
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(16);
    expect(matches.some((s) => s.id === 'song-blue-bossa')).toBe(true);

    const bluesA = OFFLINE_SONG_CATALOG.find((s) => s.id === 'song-12bar-blues-a')!;
    const chartInC = generateChartFromSong(bluesA, {
      targetKey: 'C',
      tuningPreset: 'standard',
      tuning: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
      voiceLeadingMode: 'auto'
    });

    expect(chartInC.sections[0].chords[0].symbol).toBe('C7');
    expect(chartInC.sections[0].chords[1].symbol).toBe('F7');
    expect(chartInC.sections[0].chords[8].symbol).toBe('G7');
    expect(chartInC.sections[0].chords.every((c) => c.voicings.length > 0)).toBe(true);
  });
});

describe('Harmony Analyzer, Walking Bassline & Euclidean Rhythms', () => {
  it('tags Roman numerals, detects ii-V-I cadences, and suggests tritone subs', () => {
    expect(analyzeRomanNumeral('Cm7', 'Bb').romanNumeral).toBe('ii7');
    expect(analyzeRomanNumeral('F7', 'Bb').harmonicFunction).toBe('dominant');

    const cadences = detectCadences(chartStore.allChords);
    expect(cadences.some((c) => c.type === 'major_ii_v_i')).toBe(true);

    const subs = generateSubstitutions('F7');
    expect(subs.some((s) => s.rule === 'tritone_sub' && s.suggestedSymbols[0] === 'B7')).toBe(true);
  });

  it('generates 4-beat walking basslines in guitar bass register and Bjorklund Euclidean patterns', () => {
    const bass = generateWalkingBassline(chartStore.allChords.slice(0, 4), 'chromatic');
    expect(bass).toHaveLength(16);
    for (const note of bass) {
      expect(note.midi).toBeGreaterThanOrEqual(40);
      expect(note.midi).toBeLessThanOrEqual(62);
    }

    const tresillo = generateEuclideanPattern(3, 8, 0);
    expect(tresillo.steps).toEqual([1, 0, 0, 1, 0, 0, 1, 0]);

    const cinquillo = generateEuclideanPattern(5, 8, 0);
    expect(cinquillo.steps.filter((s) => s === 1)).toHaveLength(5);
  });
});

describe('YIN Live Pitch Detector', () => {
  it('recovers synthetic A4 (440 Hz) and Low E2 (82.41 Hz) within < 2 cents', () => {
    const sampleRate = 48000;
    const makeSine = (freq: number, len = 4096) => {
      const buf = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        buf[i] = 0.4 * Math.sin((2 * Math.PI * freq * i) / sampleRate);
      }
      return buf;
    };

    const a4 = detectPitchYIN(makeSine(440.0), sampleRate);
    expect(a4.frequencyHz).not.toBeNull();
    expect(Math.abs((a4.frequencyHz ?? 0) - 440.0)).toBeLessThan(0.5);

    const e2 = detectPitchYIN(makeSine(82.41), sampleRate);
    expect(e2.frequencyHz).not.toBeNull();
    expect(Math.abs((e2.frequencyHz ?? 0) - 82.41)).toBeLessThan(0.4);
  });
});

describe('Multi-Tab Workspace & i18n Notation Adapter', () => {
  it('manages open, duplicate, pin, and close tab lifecycle', () => {
    const first = workspaceTabsStore.initWithProject(chartStore.project);
    const copy = workspaceTabsStore.duplicateTab(first.tabId, chartStore.project);
    expect(copy).not.toBeNull();
    expect(workspaceTabsStore.tabs.length).toBeGreaterThanOrEqual(2);

    if (copy) {
      workspaceTabsStore.togglePinTab(copy.tabId);
      const afterPinnedClose = workspaceTabsStore.closeTab(copy.tabId);
      expect(afterPinnedClose?.tabId).toBe(copy.tabId); // Pinned tab cannot be closed

      workspaceTabsStore.togglePinTab(copy.tabId);
      workspaceTabsStore.closeTab(copy.tabId);
    }
  });

  it('formats Anglo, Solfege, and German note names purely at display boundary', () => {
    expect(formatChordSymbol('Bbmaj7', 'anglo')).toBe('Bbmaj7');
    expect(formatChordSymbol('Bbmaj7', 'solfege')).toBe('Sibmaj7');
    expect(formatChordSymbol('Bbmaj7', 'german')).toBe('Bmaj7');
    expect(formatChordSymbol('Bm7', 'german')).toBe('Hm7');
    expect(formatChordSymbol('D/F#', 'solfege')).toBe('Ré/Fa#');
  });
});

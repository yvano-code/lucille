import { describe, expect, it } from 'vitest';
import { GUITAR_VOICE_PROFILES } from '../audioSynth';
import { COMPAS_PRESETS, getCompasById } from '../compasEngine';
import { buildFingerstyleBar, FINGERSTYLE_PATTERN_OPTIONS } from '../fingerstyleEngine';
import { detectChordFromTimeDomain } from '../tunerEngine';
import { audioStore } from '../../stores/audioStore.svelte';
import { chartStore } from '../../stores/chartStore.svelte';
import { chordPickerStore } from '../../stores/chordPickerStore.svelte';
import { libraryStore } from '../../stores/libraryStore.svelte';
import { uiStore } from '../../stores/uiStore.svelte';
import { OFFLINE_PROGRESSION_CATALOG } from '../../data/progressionCatalog';
import { OFFLINE_SONG_CATALOG } from '../../data/songCatalog';
import { parseChordTranscript } from '../chordParser';
import {
  generateChartFromProgression,
  generateChartFromSong,
  getTransposedProgressionChords,
  searchProgressions,
  searchSongs
} from '../songGenerator';
import {
  filterArpeggioPositionsByBox,
  filterPositionsByBox,
  getBarryHarrisBorrowingHints,
  getScaleNotes,
  mapArpeggioToFretboard,
  mapScaleToFretboard
} from '../theoryEngine';
import { LOCALE_OPTIONS, MESSAGES } from '../../i18n/i18nStore.svelte';

const TWELVE_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

describe('Classical, Flamenco & CAGED 5-Box Extensions', () => {
  it('computes exact note counts across all 12 keys for Phrygian Dominant, Double Harmonic Major, Spanish 8-Note, and Harmonic Minor', () => {
    for (const key of TWELVE_KEYS) {
      expect(getScaleNotes(key, 'phrygian_dominant').notes).toHaveLength(7);
      expect(getScaleNotes(key, 'double_harmonic_major').notes).toHaveLength(7);
      expect(getScaleNotes(key, 'spanish_8_note').notes).toHaveLength(8);
      expect(getScaleNotes(key, 'harmonic_minor').notes).toHaveLength(7);
    }
  });

  it('filters fretboard positions into 5 CAGED fret boxes in Standard and Drop D tunings', () => {
    const std = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    const dropD = ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'];

    const mappedStd = mapScaleToFretboard('A', 'minor_pentatonic', std, 'Am7', 15);
    const box1Std = filterPositionsByBox(mappedStd.fretboardPositions, 'A', std, 1);
    expect(box1Std.length).toBeGreaterThan(8);
    expect(box1Std.every((p) => p.fret >= 5 && p.fret <= 9)).toBe(true);

    const mappedDropD = mapScaleToFretboard('D', 'minor_pentatonic', dropD, 'Dm7', 15);
    const box1DropD = filterPositionsByBox(mappedDropD.fretboardPositions, 'D', dropD, 1);
    expect(box1DropD.length).toBeGreaterThan(8);
    expect(box1DropD.every((p) => p.fret >= 0 && p.fret <= 4)).toBe(true);
  });

  it('derives the 4 related dominant 7th chords from Barry Harris 1-note borrowing', () => {
    const hints = getBarryHarrisBorrowingHints('C', 'bh6dim');
    expect(hints).toHaveLength(4);
    const symbols = hints.map((h) => h.resultingChord);
    expect(symbols).toContain('G7');
    expect(symbols).toContain('Bb7');
  });
});

describe('Compás Engine & i18n Key Parity', () => {
  it('defines accurate accent beat maps for Pasodoble, Waltz, Odd meters, and 12/8 Flamenco', () => {
    const flamenco = getCompasById('flamenco_12');
    expect(flamenco.beatsPerBar).toBe(12);
    expect(flamenco.accentBeats).toEqual([3, 6, 8, 10, 12]);

    const pasodoble = getCompasById('pasodoble_2_4');
    expect(pasodoble.beatsPerBar).toBe(2);
    expect(pasodoble.accentBeats).toEqual([1]);

    expect(COMPAS_PRESETS.some((c) => c.id === 'odd_5_8')).toBe(true);
    expect(COMPAS_PRESETS.some((c) => c.id === 'odd_7_8')).toBe(true);
  });

  it('maintains 100% translation key parity across all 6 supported locales', () => {
    const baseKeys = Object.keys(MESSAGES.en).sort();
    for (const loc of LOCALE_OPTIONS) {
      const keys = Object.keys(MESSAGES[loc.id]).sort();
      expect(keys).toEqual(baseKeys);
    }
  });
});

describe('Fretboard Arpeggios Explorer & Voice Profiles', () => {
  it('maps triad, 7th, shell, 9th, and upper-structure arpeggios and filters by CAGED boxes', () => {
    const std = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];

    const seventh = mapArpeggioToFretboard('Cm7', 'seventh', std, 12);
    expect(seventh.notes).toEqual(['C', 'Eb', 'G', 'Bb']);
    expect(seventh.degreeLabels).toEqual(['1', 'b3', '5', 'b7']);
    expect(seventh.fretboardPositions.length).toBeGreaterThan(15);

    const shell = mapArpeggioToFretboard('F7', 'shell', std, 12);
    expect(shell.notes).toEqual(['F', 'A', 'Eb']);
    expect(shell.degreeLabels).toEqual(['1', '3', 'b7']);

    const ninth = mapArpeggioToFretboard('Bbmaj7', 'ninth', std, 12);
    expect(ninth.notes).toContain('C');
    expect(ninth.degreeLabels).toContain('9');

    const upper = mapArpeggioToFretboard('Cm7', 'upper_structure', std, 12);
    expect(upper.notes).toEqual(['Eb', 'G', 'Bb', 'D']);
    expect(upper.upperStructureHint?.symbol).toBe('Ebmaj7');

    const box1 = filterArpeggioPositionsByBox(seventh.fretboardPositions, 'C', std, 1);
    expect(box1.length).toBeGreaterThan(6);
    expect(box1.every((p) => p.fret >= 8 && p.fret <= 12)).toBe(true);
  });

  it('defines distinct acoustic profiles for Lucille Archtop, Classical Nylon, and Steel Acoustic', () => {
    expect(GUITAR_VOICE_PROFILES.lucille_archtop.label).toBe('Lucille Archtop');
    expect(GUITAR_VOICE_PROFILES.classical_nylon.bodyCutoffHz).toBeLessThan(
      GUITAR_VOICE_PROFILES.steel_acoustic.bodyCutoffHz
    );
  });
});

describe('Project, Section & Chord Authoring Workflow', () => {
  it('creates blank and templated projects, manages sections, and edits chords in place', async () => {
    libraryStore.createFolder('Jazz Setlist');
    const createdFolder = libraryStore.folders.find((f) => f.name === 'Jazz Setlist');
    expect(createdFolder).toBeDefined();

    if (createdFolder) {
      libraryStore.renameFolder(createdFolder.id, 'Blues & Jazz');
      expect(libraryStore.folders.some((f) => f.name === 'Blues & Jazz')).toBe(true);
    }

    await chartStore.createProject({
      title: 'Lucille Blues Sketch',
      artist: 'Original',
      key: 'Bb major',
      timeSignature: '4/4',
      bpm: 96,
      folderId: createdFolder?.id ?? null,
      tags: ['blues', 'practice'],
      template: 'blank'
    });

    expect(chartStore.project.meta.title).toBe('Lucille Blues Sketch');
    expect(chartStore.totalChords).toBe(0);
    expect(chartStore.project.sections).toHaveLength(1);

    const firstSectionId = chartStore.project.sections[0].id;
    const c1 = chartStore.addChordToSection(firstSectionId, 'Bb7');
    const c2 = chartStore.addChordToSection(firstSectionId, 'Eb7');
    expect(c1?.symbol).toBe('Bb7');
    expect(c2?.symbol).toBe('Eb7');
    expect(chartStore.totalChords).toBe(2);

    if (c1) {
      chartStore.replaceChordSymbol(c1.id, 'Bb9');
      expect(chartStore.project.sections[0].chords[0].symbol).toBe('Bb9');
      chartStore.shiftChord(firstSectionId, c1.id, 1);
      expect(chartStore.project.sections[0].chords[1].symbol).toBe('Bb9');
    }

    const secB = chartStore.addSection('Bridge');
    expect(chartStore.project.sections).toHaveLength(2);
    chartStore.renameSection(secB.id, 'Solo Chorus');
    expect(chartStore.project.sections[1].label).toBe('Solo Chorus');

    chartStore.insertStarterProgression(secB.id, '251');
    expect(chartStore.project.sections[1].chords).toHaveLength(4);

    if (c2) {
      chartStore.moveChordToSection(c2.id, secB.id, 0);
      expect(chartStore.project.sections[1].chords[0].symbol).toBe('Eb7');
    }

    chartStore.duplicateSection(secB.id);
    expect(chartStore.project.sections).toHaveLength(3);

    chartStore.updateProjectMeta({
      title: 'Lucille Shuffle in Bb',
      key: 'Bb major',
      bpm: 104,
      tags: ['blues', 'shuffle']
    });
    expect(chartStore.project.meta.title).toBe('Lucille Shuffle in Bb');
    expect(chartStore.project.meta.bpm).toBe(104);
    expect(chartStore.getDiatonicChordsForCurrentKey().length).toBeGreaterThanOrEqual(7);
  });

  it('tracks chord audition and clears paused resume state cleanly', () => {
    const first = chartStore.allChords[0];
    expect(first).toBeDefined();
    if (!first) return;
    audioStore.stopTransport();
    expect(audioStore.canResume).toBe(false);
    audioStore.triggerPreviewChord(first.id, first.voicing, chartStore.project.settings.tuning);
    expect(audioStore.activeChordId).toBe(first.id);
    expect(audioStore.canResume).toBe(false);
  });

  it('recognizes polyphonic chords from time-domain audio buffers in real time', () => {
    const sampleRate = 48000;
    const makeChordBuffer = (freqs: number[], len = 4096) => {
      const buf = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        let sum = 0;
        for (const f of freqs) {
          sum += 0.25 * Math.sin((2 * Math.PI * f * i) / sampleRate);
        }
        buf[i] = sum;
      }
      return buf;
    };

    // Cm7: C3 (130.81), Eb3 (155.56), G3 (196.00), Bb3 (233.08)
    const cm7 = detectChordFromTimeDomain(
      makeChordBuffer([130.81, 155.56, 196.0, 233.08]),
      sampleRate
    );
    expect(cm7.chordSymbol).toBe('Cm7');
    expect(cm7.detectedNotes).toContain('C');
    expect(cm7.detectedNotes).toContain('Eb');

    // G7: G2 (98.00), B2 (123.47), D3 (146.83), F3 (174.61)
    const g7 = detectChordFromTimeDomain(
      makeChordBuffer([98.0, 123.47, 146.83, 174.61]),
      sampleRate
    );
    expect(g7.chordSymbol).toBe('G7');
  });

  it('retains footer transport preferences when updated', () => {
    audioStore.setGroove('bossa_nova');
    audioStore.setVoice('classical_nylon');
    audioStore.setCountInBars(2);
    audioStore.setCompasId('flamenco_12');
    audioStore.toggleLoop();
    audioStore.toggleBassTrack();
    audioStore.toggleMute();

    expect(audioStore.groove).toBe('bossa_nova');
    expect(audioStore.voice).toBe('classical_nylon');
    expect(audioStore.countInBars).toBe(2);
    expect(audioStore.compasId).toBe('flamenco_12');
    expect(audioStore.loopEnabled).toBe(true);
    expect(audioStore.bassTrackEnabled).toBe(true);
    expect(audioStore.isMuted).toBe(true);
  });

  it('parses a transcript into chart sections and switches from Viewer/Library to Chords grid', () => {
    const parsed = parseChordTranscript(`[A Section]
| Cm7 | F7 | Bbmaj7 | Ebmaj7 |
| Am7b5 | D7b9 | Gm6 | Gm7 |

[B Section]
| Am7b5 | D7b9 | Gm7 | % |
| Cm7 | F7 | Bbmaj7 | % |`);

    expect(parsed.sections).toHaveLength(2);
    expect(parsed.totalChords).toBe(16);

    uiStore.setActiveView('chord_view');
    uiStore.setWorkspaceSurface('library');
    uiStore.setInspectorTab('parser');

    chartStore.applyParsedTranscript(parsed, 'Autumn Leaves (Full Form)');
    uiStore.setWorkspaceSurface('editor');
    if (uiStore.activeView === 'chord_view') {
      uiStore.setActiveView('chords');
    }
    uiStore.setInspectorTab('none');

    expect(chartStore.project.meta.title).toBe('Autumn Leaves (Full Form)');
    expect(chartStore.project.sections).toHaveLength(2);
    expect(chartStore.totalChords).toBe(16);
    expect(uiStore.workspaceSurface).toBe('editor');
    expect(uiStore.activeView).toBe('chords');
    expect(uiStore.inspectorTab).toBe('none');
  });

  it('searches minor 251 and other progressions with key detection and expands the song catalog', () => {
    const minor251 = searchProgressions('minor 251');
    expect(minor251.results.length).toBeGreaterThanOrEqual(2);
    expect(minor251.results[0].id).toBe('prog-minor-251');

    const aMinor251 = searchProgressions('a minor 251');
    expect(aMinor251.results.some((p) => p.id === 'prog-minor-251')).toBe(true);

    const bbMinor251 = searchProgressions('Bb minor 251');
    expect(bbMinor251.detectedKey).toBe('Bb');
    expect(bbMinor251.results[0].id).toBe('prog-minor-251');
    expect(getTransposedProgressionChords(bbMinor251.results[0], bbMinor251.detectedKey!)).toEqual([
      'Cm7b5',
      'F7b9',
      'Bbm6',
      'Bbm7'
    ]);

    expect(searchProgressions('backdoor').results.length).toBeGreaterThan(0);
    expect(searchProgressions('tritone sub').results.length).toBeGreaterThan(0);
    expect(searchProgressions('barry harris').results.length).toBeGreaterThanOrEqual(2);
    expect(searchProgressions('neo soul').results.length).toBeGreaterThan(0);

    expect(OFFLINE_PROGRESSION_CATALOG.length).toBeGreaterThanOrEqual(24);
    expect(OFFLINE_SONG_CATALOG.length).toBeGreaterThanOrEqual(28);
    expect(searchSongs('minor 251').length).toBeGreaterThanOrEqual(4);

    const std = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] as [
      string,
      string,
      string,
      string,
      string,
      string
    ];
    for (const song of OFFLINE_SONG_CATALOG) {
      const generated = generateChartFromSong(song, {
        tuningPreset: 'standard',
        tuning: std,
        voiceLeadingMode: 'auto'
      });
      expect(generated.sections.flatMap((s) => s.chords).length).toBeGreaterThan(0);
    }
    for (const prog of OFFLINE_PROGRESSION_CATALOG) {
      const generated = generateChartFromProgression(prog, {
        tuningPreset: 'standard',
        tuning: std,
        voiceLeadingMode: 'auto'
      });
      expect(generated.sections[0]?.chords.length).toBeGreaterThan(0);
    }
  });

  it('switches cleanly between mobile bottom tabs including Tuner, Harmony, Parser, and Projects', () => {
    uiStore.openSearch();
    uiStore.selectMobileTab('tuner');
    expect(uiStore.tunerOpen).toBe(true);
    expect(uiStore.searchOpen).toBe(false);
    expect(uiStore.activeMobileTab).toBe('tuner');

    uiStore.selectMobileTab('theory');
    expect(uiStore.tunerOpen).toBe(false);
    expect(uiStore.inspectorTab).toBe('theory');
    expect(uiStore.workspaceSurface).toBe('editor');
    expect(uiStore.activeMobileTab).toBe('theory');

    uiStore.selectMobileTab('paste');
    expect(uiStore.tunerOpen).toBe(false);
    expect(uiStore.inspectorTab).toBe('parser');
    expect(uiStore.activeMobileTab).toBe('paste');

    uiStore.selectMobileTab('projects');
    expect(uiStore.tunerOpen).toBe(false);
    expect(uiStore.inspectorTab).toBe('none');
    expect(uiStore.workspaceSurface).toBe('library');
    expect(uiStore.activeMobileTab).toBe('projects');

    uiStore.selectMobileTab('chart');
    expect(uiStore.tunerOpen).toBe(false);
    expect(uiStore.inspectorTab).toBe('none');
    expect(uiStore.workspaceSurface).toBe('editor');
    expect(uiStore.activeMobileTab).toBe('chart');
  });

  it('includes Misty, Isnt She Lovely, Girl From Ipanema, Spanish and Brazilian catalogs with aligned fingerstyle melodies', () => {
    expect(searchSongs('misty').some((s) => s.id === 'song-misty')).toBe(true);
    expect(searchSongs('isnt she lovely').some((s) => s.id === 'song-isnt-she-lovely')).toBe(true);
    expect(searchSongs('girl from ipanema').some((s) => s.id === 'song-girl-ipanema')).toBe(true);
    expect(searchSongs('spanish').length).toBeGreaterThanOrEqual(6);
    expect(searchSongs('brazilian').length).toBeGreaterThanOrEqual(8);
    expect(searchProgressions('brazilian').results.length).toBeGreaterThanOrEqual(3);
    expect(searchProgressions('spanish').results.length).toBeGreaterThanOrEqual(4);

    const std: [string, string, string, string, string, string] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];

    // Verify every authored melody array aligns 1-to-1 with its section chords
    for (const song of OFFLINE_SONG_CATALOG) {
      for (const sec of song.sections) {
        if (!sec.melody) continue;
        const parsed = parseChordTranscript(sec.progression);
        const chordCount = parsed.sections.flatMap((s) => s.chords).length;
        expect(sec.melody.length, `${song.id} / ${sec.id}`).toBe(chordCount);
      }
    }

    const misty = OFFLINE_SONG_CATALOG.find((s) => s.id === 'song-misty')!;
    const mistyChart = generateChartFromSong(misty, {
      tuningPreset: 'standard',
      tuning: std,
      voiceLeadingMode: 'auto'
    });
    const firstMistyCard = mistyChart.sections[0].chords[0];
    expect(firstMistyCard.melodyNotes?.length).toBeGreaterThanOrEqual(2);

    const bar = buildFingerstyleBar(firstMistyCard, std, {
      keyLabel: mistyChart.meta.key,
      keyCenter: mistyChart.theoryContext.keyCenter,
      beatsPerBar: 4
    });
    expect(bar.keyLabel).toContain('Eb');
    expect(bar.romanNumeral).toBe('IΔ7');
    expect(bar.melodyPlucks.length).toBeGreaterThanOrEqual(2);
    expect(bar.accompanimentPlucks.some((p) => p.rhFinger === 'p')).toBe(true);
    for (const p of bar.plucks) {
      expect(p.fret).toBeGreaterThanOrEqual(0);
      expect(p.fret).toBeLessThanOrEqual(15);
    }

    // Verify transposition updates melodyNotes too
    const mistyInC = generateChartFromSong(misty, {
      targetKey: 'C',
      tuningPreset: 'standard',
      tuning: std,
      voiceLeadingMode: 'auto'
    });
    expect(mistyInC.sections[0].chords[0].symbol).toBe('Cmaj7');
    expect(mistyInC.sections[0].chords[0].melodyNotes?.[0]?.note).toMatch(/^G/);

    // Verify fingerstyle toggle state
    uiStore.setFingerstyleEnabled(true);
    expect(uiStore.fingerstyleEnabled).toBe(true);
    uiStore.toggleFingerstyle();
    expect(uiStore.fingerstyleEnabled).toBe(false);
  });

  it('reorders chords within and across sections and keeps allChords synchronized for Staff/TAB/3-in-1', async () => {
    await chartStore.createProject({ title: 'Reorder Test', template: 'blank' });
    const sec1 = chartStore.project.sections[0].id;
    const c1 = chartStore.addChordToSection(sec1, 'Am9')!;
    const c2 = chartStore.addChordToSection(sec1, 'Dm9')!;
    const c3 = chartStore.addChordToSection(sec1, 'G13')!;
    const c4 = chartStore.addChordToSection(sec1, 'Fmaj9')!;

    expect(chartStore.allChords.map((c) => c.symbol)).toEqual(['Am9', 'Dm9', 'G13', 'Fmaj9']);

    // Drag Fmaj9 onto Dm9 within same section
    chartStore.reorderChordAny(c4.id, c2.id);
    expect(chartStore.allChords.map((c) => c.symbol)).toEqual(['Am9', 'Fmaj9', 'Dm9', 'G13']);

    // Drag across sections
    const sec2 = chartStore.addSection('Bridge');
    const c5 = chartStore.addChordToSection(sec2.id, 'Cmaj9')!;
    chartStore.reorderChordAny(c5.id, c1.id);
    expect(chartStore.allChords.map((c) => c.symbol)).toEqual(['Cmaj9', 'Am9', 'Fmaj9', 'Dm9', 'G13']);
    expect(chartStore.project.sections[0].chords.map((c) => c.id)).toContain(c5.id);
    expect(c3.symbol).toBe('G13');
  });

  it('provides warm DSP guitar voices (no rock distortion), metronome/warmth prefs, and non-overlapping song switches', async () => {
    const voiceIds = Object.keys(GUITAR_VOICE_PROFILES);
    expect(voiceIds).toEqual([
      'classical_nylon',
      'steel_acoustic',
      'lucille_archtop',
      'studio_clean'
    ]);

    audioStore.setVoice('studio_clean');
    audioStore.setWarmth(0.55);
    audioStore.setVolume(0.9);
    audioStore.setFingerstylePattern('neo_soul');
    audioStore.setMetroSound('rimshot');
    audioStore.setMetroSubdiv('triplet');
    audioStore.toggleMetroSyncWithSong();
    audioStore.setMetroVolume(0.65);

    expect(audioStore.voice).toBe('studio_clean');
    expect(audioStore.warmth).toBeCloseTo(0.55, 2);
    expect(audioStore.volume).toBeCloseTo(0.9, 2);
    expect(audioStore.fingerstylePattern).toBe('neo_soul');
    expect(audioStore.metroSound).toBe('rimshot');
    expect(audioStore.metroSubdiv).toBe('triplet');
    expect(audioStore.metroSyncWithSong).toBe(true);
    expect(audioStore.metroVolume).toBeCloseTo(0.65, 2);

    // Distinct fingerstyle patterns produce playable arrangements
    const std: [string, string, string, string, string, string] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    const sampleCard = chartStore.allChords[0];
    expect(FINGERSTYLE_PATTERN_OPTIONS.length).toBeGreaterThanOrEqual(7);
    const bossaBar = buildFingerstyleBar(sampleCard, std, { pattern: 'bossa_clave', beatsPerBar: 4 });
    const travisBar = buildFingerstyleBar(sampleCard, std, { pattern: 'travis', beatsPerBar: 4 });
    expect(bossaBar.patternId).toBe('bossa_clave');
    expect(travisBar.patternId).toBe('travis');
    expect(bossaBar.accompanimentPlucks.map((p) => p.beat)).not.toEqual(
      travisBar.accompanimentPlucks.map((p) => p.beat)
    );

    // Full-form classic songs
    const misty = OFFLINE_SONG_CATALOG.find((s) => s.id === 'song-misty')!;
    const lovely = OFFLINE_SONG_CATALOG.find((s) => s.id === 'song-isnt-she-lovely')!;
    const ipanema = OFFLINE_SONG_CATALOG.find((s) => s.id === 'song-girl-ipanema')!;
    expect(misty.sections).toHaveLength(4);
    expect(lovely.sections).toHaveLength(4);
    expect(ipanema.sections).toHaveLength(4);

    // Switching songs cancels active previews/playback immediately (zero overlap)
    audioStore.triggerPreviewChord(sampleCard.id, sampleCard.voicing, std);
    expect(audioStore.activeChordId).toBe(sampleCard.id);
    await chartStore.openFromSongRecord(misty);
    expect(audioStore.isPlaying).toBe(false);
    expect(audioStore.activeChordId).toBeNull();
  });

  it('includes Christmas and New Years standards across multiple genres with aligned fingerstyle melodies', () => {
    const christmasSongs = searchSongs('christmas');
    const newYearSongs = searchSongs('new year');
    expect(christmasSongs.length).toBeGreaterThanOrEqual(16);
    expect(newYearSongs.length).toBeGreaterThanOrEqual(3);
    expect(searchSongs('chestnuts').some((s) => s.id === 'song-christmas-song')).toBe(true);
    expect(searchSongs('auld lang syne').some((s) => s.id === 'song-auld-lang-syne')).toBe(true);
    expect(searchSongs('feliz navidad').some((s) => s.id === 'song-feliz-navidad')).toBe(true);
    expect(searchSongs('silent night').some((s) => s.id === 'song-silent-night')).toBe(true);
    expect(searchSongs('o holy night').some((s) => s.id === 'song-o-holy-night')).toBe(true);
    expect(searchSongs('sleigh ride').some((s) => s.id === 'song-sleigh-ride')).toBe(true);
    expect(searchSongs('silver bells').some((s) => s.id === 'song-silver-bells')).toBe(true);
    expect(searchProgressions('christmas').results.length).toBeGreaterThanOrEqual(1);
    expect(searchProgressions('new year').results.length).toBeGreaterThanOrEqual(1);

    const std: [string, string, string, string, string, string] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    const holidayIds = [
      'song-christmas-song',
      'song-merry-little-christmas',
      'song-white-christmas',
      'song-silent-night',
      'song-winter-wonderland',
      'song-jingle-bell-rock',
      'song-feliz-navidad',
      'song-auld-lang-syne',
      'song-new-years-eve',
      'song-let-it-snow',
      'song-o-holy-night',
      'song-all-i-want-christmas',
      'song-its-beginning-to-look',
      'song-silver-bells',
      'song-santa-claus-comin',
      'song-greensleeves-christmas',
      'song-sleigh-ride',
      'song-rockin-around-christmas',
      'song-o-christmas-tree',
      'song-los-peces-en-el-rio'
    ];
    for (const id of holidayIds) {
      const rec = OFFLINE_SONG_CATALOG.find((s) => s.id === id);
      expect(rec, id).toBeDefined();
      if (!rec) continue;
      for (const sec of rec.sections) {
        const chordCount = parseChordTranscript(sec.progression).sections.flatMap((s) => s.chords).length;
        expect(sec.melody?.length, `${rec.id} / ${sec.id}`).toBe(chordCount);
      }
      const chart = generateChartFromSong(rec, {
        tuningPreset: 'standard',
        tuning: std,
        voiceLeadingMode: 'auto'
      });
      const first = chart.sections[0].chords[0];
      expect(first.melodyNotes?.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('replaces individual chords in place across views via chordPickerStore while keeping melodyNotes', async () => {
    const misty = OFFLINE_SONG_CATALOG.find((s) => s.id === 'song-misty')!;
    await chartStore.openFromSongRecord(misty);
    const bar1 = chartStore.allChords[0];
    const origId = bar1.id;
    const origMelodyCount = bar1.melodyNotes?.length ?? 0;

    chordPickerStore.openForChartChord(bar1, { clientX: 120, clientY: 120 });
    expect(chordPickerStore.isOpen).toBe(true);
    expect(chordPickerStore.active?.currentSymbol).toBe(bar1.symbol);

    chordPickerStore.active?.onSelect('Ebmaj9');
    chordPickerStore.close();

    const updated = chartStore.allChords[0];
    expect(updated.id).toBe(origId);
    expect(updated.symbol).toBe('Ebmaj9');
    expect(updated.melodyNotes?.length).toBe(origMelodyCount);
  });
});

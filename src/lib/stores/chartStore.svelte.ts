import { Key, Note } from 'tonal';
import type { SongProgressionRecord } from '../data/songCatalog';
import type { ProgressionTemplate } from '../data/progressionCatalog';
import { getTuningPreset, lookupChordVoicings } from '../engine/chordDb';
import type { ParsedTranscriptResult } from '../engine/chordParser';
import {
  generateChartFromProgression,
  generateChartFromSong,
  getTransposedProgressionChords
} from '../engine/songGenerator';
import { isTauriRuntime, storageAdapter, tauriInvoke } from '../engine/storageAdapter';
import { workspaceTabsStore } from '../workspace/workspaceTabsStore.svelte';
import {
  applyVoiceLeadingToSections,
  getVoicingsForTuning,
  relabelVoicingSymbol,
  type TuningTransformMode
} from '../engine/voicingEngine';
import { libraryStore } from './libraryStore.svelte';
import type {
  ChartProject,
  ChartSection,
  ChordCardItem,
  MelodyNoteEvent,
  TuningPresetId,
  VoiceLeadingMode,
  WorkspaceViewMode
} from '../types/schema';

function makeChordCard(
  id: string,
  symbol: string,
  tuning: string[] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
  tuningPreset: TuningPresetId = 'standard',
  options?: {
    romanNumeral?: string;
    preferredIndex?: number;
    lyric?: string;
    melodyNotes?: MelodyNoteEvent[];
  }
): ChordCardItem {
  const voicings = getVoicingsForTuning(symbol, tuning, tuningPreset);
  const idx = Math.min(options?.preferredIndex ?? 0, Math.max(0, voicings.length - 1));
  return {
    id,
    symbol,
    romanNumeral: options?.romanNumeral,
    pinnedVoicing: false,
    voicingIndex: idx,
    voicings,
    voicing: voicings[idx] ?? {
      frets: [-1, -1, -1, -1, -1, -1],
      fingers: [0, 0, 0, 0, 0, 0],
      baseFret: 1,
      barres: []
    },
    lyric: options?.lyric,
    ...(options?.melodyNotes ? { melodyNotes: options.melodyNotes } : {})
  };
}

function buildAutumnLeavesSample(): ChartProject {
  const stdTuning: [string, string, string, string, string, string] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
  return {
    schemaVersion: '1.0.0',
    meta: {
      id: 'proj-autumn-leaves',
      title: 'Autumn Leaves (A Section)',
      artist: 'Joseph Kosma',
      bpm: 120,
      key: 'G minor',
      timeSignature: '4/4',
      createdAt: '2026-12-23T08:00:00Z',
      updatedAt: '2026-12-23T12:00:00Z'
    },
    settings: {
      gridColumns: 4,
      tuning: stdTuning,
      tuningPreset: 'standard',
      voiceLeadingMode: 'auto',
      ollamaEnabled: false,
      ollamaModel: 'llama3.2'
    },
    theoryContext: {
      keyCenter: 'Bb',
      defaultScaleFamily: 'barry_harris',
      showAvoidNotes: false,
      showBarryHarrisRoles: true
    },
    sections: [
      {
        id: 'sec-a1',
        label: 'A1 — Major ii–V–I–IV (Bb)',
        chords: [
          makeChordCard('ch-1', 'Cm7', stdTuning, 'standard', {
            romanNumeral: 'ii7',
            preferredIndex: 1,
            melodyNotes: [
              { note: 'G4', beat: 1, durationBeats: 1 },
              { note: 'A4', beat: 2, durationBeats: 1 },
              { note: 'Bb4', beat: 3, durationBeats: 2 }
            ]
          }),
          makeChordCard('ch-2', 'F7', stdTuning, 'standard', {
            romanNumeral: 'V7',
            preferredIndex: 0,
            melodyNotes: [
              { note: 'Eb5', beat: 1, durationBeats: 2 },
              { note: 'D5', beat: 3, durationBeats: 1 },
              { note: 'C5', beat: 4, durationBeats: 1 }
            ]
          }),
          makeChordCard('ch-3', 'Bbmaj7', stdTuning, 'standard', {
            romanNumeral: 'IΔ7',
            preferredIndex: 0,
            melodyNotes: [
              { note: 'D5', beat: 1, durationBeats: 2 },
              { note: 'F4', beat: 3, durationBeats: 1 },
              { note: 'G4', beat: 4, durationBeats: 1 }
            ]
          }),
          makeChordCard('ch-4', 'Ebmaj7', stdTuning, 'standard', {
            romanNumeral: 'IVΔ7',
            preferredIndex: 1,
            melodyNotes: [
              { note: 'A4', beat: 1, durationBeats: 2 },
              { note: 'C5', beat: 3, durationBeats: 1 },
              { note: 'Bb4', beat: 4, durationBeats: 1 }
            ]
          })
        ]
      },
      {
        id: 'sec-a2',
        label: 'A2 — Minor iiø7–V7b9–i (Gm)',
        chords: [
          makeChordCard('ch-5', 'Am7b5', stdTuning, 'standard', {
            romanNumeral: 'iiø7',
            preferredIndex: 0,
            melodyNotes: [
              { note: 'C5', beat: 1, durationBeats: 1 },
              { note: 'Eb4', beat: 2, durationBeats: 1 },
              { note: 'F4', beat: 3, durationBeats: 1 },
              { note: 'G4', beat: 4, durationBeats: 1 }
            ]
          }),
          makeChordCard('ch-6', 'D7b9', stdTuning, 'standard', {
            romanNumeral: 'V7b9',
            preferredIndex: 0,
            melodyNotes: [
              { note: 'A4', beat: 1, durationBeats: 2 },
              { note: 'F#4', beat: 3, durationBeats: 1 },
              { note: 'A4', beat: 4, durationBeats: 1 }
            ]
          }),
          makeChordCard('ch-7', 'Gm6', stdTuning, 'standard', {
            romanNumeral: 'i6',
            preferredIndex: 0,
            melodyNotes: [
              { note: 'G4', beat: 1, durationBeats: 3 },
              { note: 'D4', beat: 4, durationBeats: 1 }
            ]
          }),
          makeChordCard('ch-8', 'Gm7', stdTuning, 'standard', {
            romanNumeral: 'i7',
            preferredIndex: 0,
            melodyNotes: [
              { note: 'G4', beat: 1, durationBeats: 2 },
              { note: 'Bb4', beat: 3, durationBeats: 2 }
            ]
          })
        ]
      }
    ]
  };
}

function buildBbCadenceSample(): ChartProject {
  const stdTuning: [string, string, string, string, string, string] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
  return {
    schemaVersion: '1.0.0',
    meta: {
      id: 'proj-bb-major-251',
      title: 'Bb Major ii–V–I–IV',
      artist: 'Warmup Cadence',
      bpm: 110,
      key: 'Bb major',
      timeSignature: '4/4',
      createdAt: '2026-12-23T08:00:00Z',
      updatedAt: '2026-12-23T10:15:00Z'
    },
    settings: {
      gridColumns: 4,
      tuning: stdTuning,
      tuningPreset: 'standard',
      voiceLeadingMode: 'auto',
      ollamaEnabled: false,
      ollamaModel: 'llama3.2'
    },
    theoryContext: {
      keyCenter: 'Bb',
      defaultScaleFamily: 'major_mode',
      showAvoidNotes: false,
      showBarryHarrisRoles: false
    },
    sections: [
      {
        id: 'sec-main',
        label: '4-Bar Progression',
        chords: [
          makeChordCard('ch-bb-1', 'Cm7', stdTuning, 'standard', { romanNumeral: 'ii7', preferredIndex: 1 }),
          makeChordCard('ch-bb-2', 'F7', stdTuning, 'standard', { romanNumeral: 'V7', preferredIndex: 0 }),
          makeChordCard('ch-bb-3', 'Bbmaj7', stdTuning, 'standard', { romanNumeral: 'IΔ7', preferredIndex: 0 }),
          makeChordCard('ch-bb-4', 'Ebmaj7', stdTuning, 'standard', { romanNumeral: 'IVΔ7', preferredIndex: 1 })
        ]
      }
    ]
  };
}

function buildBossaSample(): ChartProject {
  const stdTuning: [string, string, string, string, string, string] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
  return {
    schemaVersion: '1.0.0',
    meta: {
      id: 'proj-bossa-sketch',
      title: 'Bossa Sketch in C',
      artist: 'Original',
      bpm: 124,
      key: 'C major',
      timeSignature: '4/4',
      createdAt: '2026-12-22T18:20:00Z',
      updatedAt: '2026-12-22T18:20:00Z'
    },
    settings: {
      gridColumns: 4,
      tuning: stdTuning,
      tuningPreset: 'standard',
      voiceLeadingMode: 'mid',
      ollamaEnabled: false,
      ollamaModel: 'llama3.2'
    },
    theoryContext: {
      keyCenter: 'C',
      defaultScaleFamily: 'major_mode',
      showAvoidNotes: false,
      showBarryHarrisRoles: false
    },
    sections: [
      {
        id: 'sec-bossa-a',
        label: 'A Section',
        chords: [
          makeChordCard('ch-bs-1', 'Cmaj7', stdTuning, 'standard', { romanNumeral: 'IΔ7', preferredIndex: 0 }),
          makeChordCard('ch-bs-2', 'A7', stdTuning, 'standard', { romanNumeral: 'V7/ii', preferredIndex: 0 }),
          makeChordCard('ch-bs-3', 'Dm7', stdTuning, 'standard', { romanNumeral: 'ii7', preferredIndex: 0 }),
          makeChordCard('ch-bs-4', 'G7', stdTuning, 'standard', { romanNumeral: 'V7', preferredIndex: 0 })
        ]
      }
    ]
  };
}

function buildDropDSample(): ChartProject {
  const dropDTuning: [string, string, string, string, string, string] = ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'];
  return {
    schemaVersion: '1.0.0',
    meta: {
      id: 'proj-drop-d-folk',
      title: 'Drop D Modal Etude',
      artist: 'Study',
      bpm: 96,
      timeSignature: '3/4',
      key: 'D minor',
      createdAt: '2026-12-21T16:40:00Z',
      updatedAt: '2026-12-21T16:40:00Z'
    },
    settings: {
      gridColumns: 4,
      tuning: dropDTuning,
      tuningPreset: 'drop_d',
      voiceLeadingMode: 'open',
      ollamaEnabled: false,
      ollamaModel: 'llama3.2'
    },
    theoryContext: {
      keyCenter: 'D',
      defaultScaleFamily: 'major_mode',
      showAvoidNotes: false,
      showBarryHarrisRoles: false
    },
    sections: [
      {
        id: 'sec-dd-1',
        label: 'Theme',
        chords: [
          makeChordCard('ch-dd-1', 'Dm', dropDTuning, 'drop_d', { romanNumeral: 'i', preferredIndex: 0 }),
          makeChordCard('ch-dd-2', 'C', dropDTuning, 'drop_d', { romanNumeral: 'bVII', preferredIndex: 0 }),
          makeChordCard('ch-dd-3', 'Bb', dropDTuning, 'drop_d', { romanNumeral: 'bVI', preferredIndex: 0 }),
          makeChordCard('ch-dd-4', 'A7', dropDTuning, 'drop_d', { romanNumeral: 'V7', preferredIndex: 0 })
        ]
      }
    ]
  };
}

const SAMPLE_BUILDERS: Record<string, () => ChartProject> = {
  'proj-autumn-leaves': buildAutumnLeavesSample,
  'proj-bb-major-251': buildBbCadenceSample,
  'proj-bossa-sketch': buildBossaSample,
  'proj-drop-d-folk': buildDropDSample
};

function createChartStore() {
  let project = $state<ChartProject>(buildAutumnLeavesSample());
  let selectedChordId = $state<string | null>('ch-1');
  let tuningMode = $state<TuningTransformMode>('shape_shift');
  let tuningModalOpen = $state(false);
  let saveTimer: number | null = null;
  let undoStack = $state<string[]>([]);
  let redoStack = $state<string[]>([]);
  const beforeProjectSwitchListeners = new Set<() => void>();

  function registerBeforeProjectSwitch(listener: () => void): () => void {
    beforeProjectSwitchListeners.add(listener);
    return () => beforeProjectSwitchListeners.delete(listener);
  }

  function notifyBeforeProjectSwitch(): void {
    for (const listener of beforeProjectSwitchListeners) {
      try {
        listener();
      } catch {
        // Ignore listener errors
      }
    }
  }

  const allChords = $derived(project.sections.flatMap((sec) => sec.chords));
  const totalChords = $derived(allChords.length);
  const selectedChord = $derived(allChords.find((c) => c.id === selectedChordId) ?? null);
  const canUndo = $derived(undoStack.length > 0);
  const canRedo = $derived(redoStack.length > 0);

  function pushUndoSnapshot() {
    const snap = JSON.stringify(project);
    undoStack = [...undoStack.slice(-49), snap];
    redoStack = [];
  }

  function undo() {
    if (undoStack.length === 0) return;
    const prevJson = undoStack[undoStack.length - 1];
    undoStack = undoStack.slice(0, -1);
    redoStack = [...redoStack.slice(-49), JSON.stringify(project)];
    project = JSON.parse(prevJson) as ChartProject;
    if (!project.sections.some((s) => s.chords.some((c) => c.id === selectedChordId))) {
      selectedChordId = project.sections[0]?.chords[0]?.id ?? null;
    }
    persistActiveChart();
  }

  function redo() {
    if (redoStack.length === 0) return;
    const nextJson = redoStack[redoStack.length - 1];
    redoStack = redoStack.slice(0, -1);
    undoStack = [...undoStack.slice(-49), JSON.stringify(project)];
    project = JSON.parse(nextJson) as ChartProject;
    if (!project.sections.some((s) => s.chords.some((c) => c.id === selectedChordId))) {
      selectedChordId = project.sections[0]?.chords[0]?.id ?? null;
    }
    persistActiveChart();
  }

  function persistActiveChart(markDirty = true) {
    project.meta.updatedAt = new Date().toISOString();
    libraryStore.upsertProjectFromChart(project);
    workspaceTabsStore.updateActiveTabState(
      project,
      {
        gridColumns: project.settings.gridColumns,
        selectedChordId
      },
      markDirty
    );

    if (typeof window === 'undefined') {
      void storageAdapter.saveChart(project);
      return;
    }
    if (saveTimer !== null) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      void storageAdapter.saveChart(project);
    }, 150);
  }

  async function hydrateFromStorage() {
    await libraryStore.hydrateFromStorage();
    for (const [id, builder] of Object.entries(SAMPLE_BUILDERS)) {
      const existing = await storageAdapter.loadChart(id);
      if (!existing) {
        await storageAdapter.saveChart(builder());
      }
    }
    const storedActive = await storageAdapter.loadChart(project.meta.id);
    if (storedActive) {
      project = storedActive;
      selectedChordId = storedActive.sections[0]?.chords[0]?.id ?? null;
    }
    const activeTab = workspaceTabsStore.initWithProject(project);
    if (activeTab.projectSnapshot) {
      project = activeTab.projectSnapshot;
      selectedChordId = activeTab.sessionState.selectedChordId;
    }
  }

  function setGridColumns(cols: number) {
    const clamped = Math.max(2, Math.min(6, cols));
    project.settings.gridColumns = clamped;
    persistActiveChart();
  }

  function setBpm(bpm: number) {
    const clamped = Math.max(40, Math.min(240, Math.round(bpm)));
    project.meta.bpm = clamped;
    persistActiveChart();
  }

  function setTuningMode(mode: TuningTransformMode) {
    tuningMode = mode;
  }

  function openTuningModal() {
    tuningModalOpen = true;
  }

  function closeTuningModal() {
    tuningModalOpen = false;
  }

  function setTuningPreset(presetId: TuningPresetId, mode: TuningTransformMode = tuningMode) {
    pushUndoSnapshot();
    const preset = getTuningPreset(presetId);
    const nextTuning = [...preset.strings] as [string, string, string, string, string, string];
    project.settings.tuningPreset = preset.id;
    project.settings.tuning = nextTuning;

    if (mode === 'keep_shapes') {
      for (const section of project.sections) {
        for (const card of section.chords) {
          card.symbol = relabelVoicingSymbol(card.voicing, nextTuning, card.symbol);
        }
      }
      return;
    }

    for (const section of project.sections) {
      for (const card of section.chords) {
        if (card.pinnedVoicing) continue;
        const voicings = getVoicingsForTuning(card.symbol, nextTuning, preset.id);
        card.voicings = voicings;
        card.voicingIndex = 0;
        card.voicing = voicings[0] ?? lookupChordVoicings(card.symbol)[0];
      }
    }

    applyVoiceLeadingToSections(project.sections, project.settings.voiceLeadingMode, nextTuning);
    persistActiveChart();
  }

  function setVoiceLeadingMode(mode: VoiceLeadingMode) {
    pushUndoSnapshot();
    project.settings.voiceLeadingMode = mode;
    void runVoiceLeadingPass();
    persistActiveChart();
  }

  async function runVoiceLeadingPass() {
    if (
      isTauriRuntime() &&
      project.settings.voiceLeadingMode === 'auto' &&
      allChords.length >= 12
    ) {
      try {
        const slots = allChords.map((c) => ({
          pinned: c.pinnedVoicing,
          pinnedIndex: c.voicingIndex,
          candidates: c.voicings.map((v) => ({
            frets: v.frets,
            baseFret: v.baseFret
          }))
        }));
        const tuningMidis = project.settings.tuning.map((n) => Note.midi(n) ?? 40);
        const indices = await tauriInvoke<number[]>('compute_voicings', {
          slots,
          tuningMidis
        });
        if (indices.length === allChords.length) {
          allChords.forEach((card, idx) => {
            const chosen = indices[idx];
            if (!card.pinnedVoicing && card.voicings[chosen]) {
              card.voicingIndex = chosen;
              card.voicing = card.voicings[chosen];
            }
          });
          return;
        }
      } catch {
        // Fallback to TypeScript DP solver
      }
    }

    applyVoiceLeadingToSections(
      project.sections,
      project.settings.voiceLeadingMode,
      project.settings.tuning
    );
  }

  function selectChord(id: string | null) {
    selectedChordId = id;
  }

  function moveSelectionBy(delta: number) {
    const list = allChords;
    if (list.length === 0) return;
    const idx = list.findIndex((c) => c.id === selectedChordId);
    const nextIdx = idx < 0 ? 0 : Math.max(0, Math.min(list.length - 1, idx + delta));
    selectedChordId = list[nextIdx].id;
  }

  function cycleVoicing(chordId: string, delta: -1 | 1) {
    for (const section of project.sections) {
      const card = section.chords.find((c) => c.id === chordId);
      if (!card || card.voicings.length <= 1) continue;
      pushUndoSnapshot();
      const len = card.voicings.length;
      const nextIdx = (card.voicingIndex + delta + len) % len;
      card.voicingIndex = nextIdx;
      card.voicing = card.voicings[nextIdx];
      persistActiveChart();
      return;
    }
  }

  function togglePinVoicing(chordId: string) {
    for (const section of project.sections) {
      const card = section.chords.find((c) => c.id === chordId);
      if (card) {
        pushUndoSnapshot();
        card.pinnedVoicing = !card.pinnedVoicing;
        persistActiveChart();
        return;
      }
    }
  }

  function duplicateChord(chordId: string) {
    for (const section of project.sections) {
      const idx = section.chords.findIndex((c) => c.id === chordId);
      if (idx === -1) continue;
      pushUndoSnapshot();
      const source = section.chords[idx];
      const clone: ChordCardItem = {
        ...JSON.parse(JSON.stringify(source)),
        id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      };
      section.chords.splice(idx + 1, 0, clone);
      selectedChordId = clone.id;
      persistActiveChart();
      return;
    }
  }

  function reorderChord(sectionId: string, fromId: string, toId: string) {
    if (fromId === toId) return;
    const section = project.sections.find((s) => s.id === sectionId);
    if (!section) return;
    const fromIdx = section.chords.findIndex((c) => c.id === fromId);
    const toIdx = section.chords.findIndex((c) => c.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;
    pushUndoSnapshot();
    const [moved] = section.chords.splice(fromIdx, 1);
    section.chords.splice(toIdx, 0, moved);
    if (project.settings.voiceLeadingMode === 'auto') {
      applyVoiceLeadingToSections(
        project.sections,
        'auto',
        project.settings.tuning
      );
    }
    persistActiveChart();
  }

  function addChordToSection(
    sectionId: string,
    symbol: string,
    options?: { insertAt?: number; preferredVoicingIndex?: number; lyric?: string }
  ): ChordCardItem | null {
    const clean = symbol.trim();
    if (!clean) return null;
    pushUndoSnapshot();
    if (project.sections.length === 0) {
      project.sections.push({ id: `sec-${Date.now()}`, label: 'A Section', chords: [] });
    }
    const targetSection =
      project.sections.find((s) => s.id === sectionId) ?? project.sections[0];
    const newId = `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const card = makeChordCard(
      newId,
      clean,
      project.settings.tuning,
      project.settings.tuningPreset,
      {
        preferredIndex: options?.preferredVoicingIndex,
        lyric: options?.lyric
      }
    );
    if (options?.preferredVoicingIndex !== undefined) {
      card.pinnedVoicing = true;
    }
    if (
      options?.insertAt !== undefined &&
      options.insertAt >= 0 &&
      options.insertAt <= targetSection.chords.length
    ) {
      targetSection.chords.splice(options.insertAt, 0, card);
    } else {
      targetSection.chords.push(card);
    }
    selectedChordId = newId;
    if (project.settings.voiceLeadingMode === 'auto' && options?.preferredVoicingIndex === undefined) {
      void runVoiceLeadingPass();
    }
    persistActiveChart();
    return card;
  }

  function addChordToActiveSection(symbol: string, preferredVoicingIndex?: number) {
    const selectedSection =
      project.sections.find((s) => s.chords.some((c) => c.id === selectedChordId)) ??
      project.sections[0];
    const targetSectionId = selectedSection?.id ?? `sec-${Date.now()}`;
    addChordToSection(targetSectionId, symbol, { preferredVoicingIndex });
  }

  function replaceChordSymbol(chordId: string, nextSymbol: string): ChordCardItem | null {
    const clean = nextSymbol.trim();
    if (!clean) return null;
    for (const section of project.sections) {
      const idx = section.chords.findIndex((c) => c.id === chordId);
      if (idx === -1) continue;
      pushUndoSnapshot();
      const existing = section.chords[idx];
      const replacement = makeChordCard(
        existing.id,
        clean,
        project.settings.tuning,
        project.settings.tuningPreset,
        {
          lyric: existing.lyric,
          melodyNotes: existing.melodyNotes
        }
      );
      section.chords[idx] = replacement;
      if (project.settings.voiceLeadingMode === 'auto') {
        void runVoiceLeadingPass();
      }
      persistActiveChart();
      return section.chords[idx];
    }
    return null;
  }

  function shiftChord(sectionId: string, chordId: string, delta: -1 | 1) {
    const section = project.sections.find((s) => s.id === sectionId);
    if (!section) return;
    const idx = section.chords.findIndex((c) => c.id === chordId);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= section.chords.length) return;
    pushUndoSnapshot();
    const [moved] = section.chords.splice(idx, 1);
    section.chords.splice(nextIdx, 0, moved);
    if (project.settings.voiceLeadingMode === 'auto') {
      void runVoiceLeadingPass();
    }
    persistActiveChart();
  }

  function moveChordToSection(chordId: string, targetSectionId: string, targetIndex?: number) {
    const sourceSection = project.sections.find((s) => s.chords.some((c) => c.id === chordId));
    const targetSection = project.sections.find((s) => s.id === targetSectionId);
    if (!sourceSection || !targetSection) return;
    const idx = sourceSection.chords.findIndex((c) => c.id === chordId);
    if (idx === -1) return;
    pushUndoSnapshot();
    const [moved] = sourceSection.chords.splice(idx, 1);
    if (targetIndex !== undefined && targetIndex >= 0 && targetIndex <= targetSection.chords.length) {
      targetSection.chords.splice(targetIndex, 0, moved);
    } else {
      targetSection.chords.push(moved);
    }
    selectedChordId = moved.id;
    if (project.settings.voiceLeadingMode === 'auto') {
      applyVoiceLeadingToSections(project.sections, 'auto', project.settings.tuning);
    }
    persistActiveChart();
  }

  function reorderChordAny(fromChordId: string, toChordId: string) {
    if (fromChordId === toChordId) return;
    const fromSec = project.sections.find((s) => s.chords.some((c) => c.id === fromChordId));
    const toSec = project.sections.find((s) => s.chords.some((c) => c.id === toChordId));
    if (!fromSec || !toSec) return;
    if (fromSec.id === toSec.id) {
      reorderChord(fromSec.id, fromChordId, toChordId);
      return;
    }
    const targetIdx = toSec.chords.findIndex((c) => c.id === toChordId);
    if (targetIdx === -1) return;
    moveChordToSection(fromChordId, toSec.id, targetIdx);
  }

  function addSection(label?: string): ChartSection {
    pushUndoSnapshot();
    const defaultNames = ['A Section', 'B Section', 'Chorus', 'Bridge', 'Solo', 'Outro'];
    const fallbackLabel =
      defaultNames[project.sections.length] ?? `Section ${project.sections.length + 1}`;
    const created: ChartSection = {
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: label?.trim() || fallbackLabel,
      chords: []
    };
    project.sections.push(created);
    persistActiveChart();
    return created;
  }

  function renameSection(sectionId: string, label: string) {
    const clean = label.trim();
    if (!clean) return;
    const sec = project.sections.find((s) => s.id === sectionId);
    if (!sec || sec.label === clean) return;
    pushUndoSnapshot();
    sec.label = clean;
    persistActiveChart();
  }

  function duplicateSection(sectionId: string) {
    const idx = project.sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) return;
    pushUndoSnapshot();
    const source = project.sections[idx];
    const clonedChords = source.chords.map((c, cIdx) => ({
      ...(JSON.parse(JSON.stringify(c)) as ChordCardItem),
      id: `ch-${Date.now()}-${cIdx}-${Math.random().toString(36).slice(2, 5)}`
    }));
    const copy: ChartSection = {
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: `${source.label} (Copy)`,
      chords: clonedChords
    };
    project.sections.splice(idx + 1, 0, copy);
    persistActiveChart();
  }

  function moveSection(sectionId: string, delta: -1 | 1) {
    const idx = project.sections.findIndex((s) => s.id === sectionId);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= project.sections.length) return;
    pushUndoSnapshot();
    const [moved] = project.sections.splice(idx, 1);
    project.sections.splice(nextIdx, 0, moved);
    persistActiveChart();
  }

  function clearSection(sectionId: string) {
    const sec = project.sections.find((s) => s.id === sectionId);
    if (!sec || sec.chords.length === 0) return;
    pushUndoSnapshot();
    sec.chords = [];
    if (!allChords.some((c) => c.id === selectedChordId)) {
      selectedChordId = project.sections.flatMap((s) => s.chords)[0]?.id ?? null;
    }
    persistActiveChart();
  }

  function removeSection(sectionId: string) {
    if (project.sections.length <= 1) {
      clearSection(sectionId);
      return;
    }
    const idx = project.sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) return;
    pushUndoSnapshot();
    project.sections.splice(idx, 1);
    if (!allChords.some((c) => c.id === selectedChordId)) {
      selectedChordId = project.sections.flatMap((s) => s.chords)[0]?.id ?? null;
    }
    persistActiveChart();
  }

  function getDiatonicChordsForCurrentKey(): { symbol: string; roman: string }[] {
    const keyStr = project.meta.key || `${project.theoryContext.keyCenter || 'C'} major`;
    const isMinor = /minor|m$/i.test(keyStr) && !/maj/i.test(keyStr);
    const tonic = project.theoryContext.keyCenter || keyStr.split(/\s+/)[0] || 'C';

    if (isMinor) {
      const m = Key.minorKey(tonic);
      const natural = m.natural;
      const chords = [...natural.chords];
      const grades = ['i7', 'iiø7', 'bIIIΔ7', 'iv7', 'V7', 'bVIΔ7', 'bVII7'];
      if (chords.length >= 7) {
        // Use harmonic minor V7 for guitar/jazz minor usability
        const vRoot = Note.simplify(m.harmonic.scale[4] ?? 'G');
        const list = [
          `${chords[0]}`,
          `${chords[1]}`,
          `${chords[2]}`,
          `${chords[3]}`,
          `${vRoot}7`,
          `${chords[5]}`,
          `${chords[6]}`
        ];
        return list.map((sym, idx) => ({
          symbol: sym.replace('m7b5', 'm7b5'),
          roman: grades[idx] ?? ''
        }));
      }
    }

    const maj = Key.majorKey(tonic);
    const grades = ['IΔ7', 'ii7', 'iii7', 'IVΔ7', 'V7', 'vi7', 'viiø7'];
    if (maj.chords.length >= 7) {
      return maj.chords.slice(0, 7).map((sym, idx) => ({
        symbol: sym,
        roman: grades[idx] ?? ''
      }));
    }

    return [
      { symbol: 'Cmaj7', roman: 'IΔ7' },
      { symbol: 'Dm7', roman: 'ii7' },
      { symbol: 'Em7', roman: 'iii7' },
      { symbol: 'Fmaj7', roman: 'IVΔ7' },
      { symbol: 'G7', roman: 'V7' },
      { symbol: 'Am7', roman: 'vi7' },
      { symbol: 'Bm7b5', roman: 'viiø7' }
    ];
  }

  function insertStarterProgression(
    sectionId: string,
    pattern: '251' | 'minor251' | 'turnaround' | 'blues12'
  ) {
    const diatonic = getDiatonicChordsForCurrentKey();
    const tonic = diatonic[0]?.symbol.replace(/maj7|m7|7/g, '') || 'C';
    const ivRoot = diatonic[3]?.symbol.replace(/maj7|m7|7/g, '') || 'F';
    const vRoot = diatonic[4]?.symbol.replace(/maj7|m7|7/g, '') || 'G';

    let symbols: string[] = [];
    if (pattern === '251') {
      symbols = [diatonic[1].symbol, diatonic[4].symbol, diatonic[0].symbol, diatonic[3].symbol];
    } else if (pattern === 'minor251') {
      const minorRoot = project.theoryContext.keyCenter || tonic;
      const minorKey = Key.minorKey(minorRoot);
      const iiHalfDim = `${minorKey.natural.scale[1] ?? diatonic[1].symbol.replace(/m7.*/, '')}m7b5`;
      const vDom = `${minorKey.harmonic.scale[4] ?? vRoot}7b9`;
      symbols = [iiHalfDim, vDom, `${minorRoot}m6`, `${minorRoot}m7`];
    } else if (pattern === 'turnaround') {
      symbols = [diatonic[0].symbol, diatonic[5].symbol, diatonic[1].symbol, diatonic[4].symbol];
    } else {
      symbols = [
        `${tonic}7`, `${ivRoot}7`, `${tonic}7`, `${tonic}7`,
        `${ivRoot}7`, `${ivRoot}7`, `${tonic}7`, `${tonic}7`,
        `${diatonic[1].symbol}`, `${vRoot}7`, `${tonic}7`, `${vRoot}7`
      ];
    }

    pushUndoSnapshot();
    if (project.sections.length === 0) {
      project.sections.push({ id: sectionId || `sec-${Date.now()}`, label: 'A Section', chords: [] });
    }
    const targetSection = project.sections.find((s) => s.id === sectionId) ?? project.sections[0];
    const cards = symbols.map((sym, idx) =>
      makeChordCard(
        `ch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        sym,
        project.settings.tuning,
        project.settings.tuningPreset
      )
    );
    targetSection.chords.push(...cards);
    selectedChordId = cards[0]?.id ?? selectedChordId;
    if (project.settings.voiceLeadingMode === 'auto') {
      void runVoiceLeadingPass();
    }
    persistActiveChart();
  }

  function updateProjectMeta(patch: {
    title?: string;
    artist?: string;
    key?: string;
    timeSignature?: string;
    bpm?: number;
    folderId?: string | null;
    tags?: string[];
  }) {
    pushUndoSnapshot();
    if (patch.title !== undefined && patch.title.trim()) {
      project.meta.title = patch.title.trim();
    }
    if (patch.artist !== undefined) {
      project.meta.artist = patch.artist.trim() || 'Original';
    }
    if (patch.key !== undefined && patch.key.trim()) {
      project.meta.key = patch.key.trim();
      const keyCenter = patch.key.trim().split(/\s+/)[0];
      if (keyCenter) {
        project.theoryContext.keyCenter = keyCenter;
      }
    }
    if (patch.timeSignature !== undefined && patch.timeSignature.trim()) {
      project.meta.timeSignature = patch.timeSignature.trim();
    }
    if (patch.bpm !== undefined) {
      project.meta.bpm = Math.max(40, Math.min(240, Math.round(patch.bpm)));
    }
    project.meta.updatedAt = new Date().toISOString();
    libraryStore.upsertProjectFromChart(project, {
      ...(patch.folderId !== undefined ? { folderId: patch.folderId } : {}),
      ...(patch.tags !== undefined ? { tags: patch.tags } : {})
    });
    workspaceTabsStore.updateActiveTabState(
      project,
      { gridColumns: project.settings.gridColumns, selectedChordId },
      true
    );
    if (typeof window === 'undefined') {
      void storageAdapter.saveChart(project);
    } else {
      if (saveTimer !== null) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        void storageAdapter.saveChart(project);
      }, 120);
    }
  }

  async function renameProjectById(projectId: string, newTitle: string) {
    const clean = newTitle.trim();
    if (!clean) return;
    if (project.meta.id === projectId) {
      updateProjectMeta({ title: clean });
      return;
    }
    libraryStore.renameProject(projectId, clean);
    workspaceTabsStore.syncProjectTitleOnTabs(projectId, clean);
    const loaded = await storageAdapter.loadChart(projectId);
    if (loaded) {
      loaded.meta.title = clean;
      loaded.meta.updatedAt = new Date().toISOString();
      await storageAdapter.saveChart(loaded);
    }
  }

  function applyParsedTranscript(parsed: ParsedTranscriptResult, title?: string) {
    if (parsed.sections.length === 0) return;
    pushUndoSnapshot();

    const newSections: ChartSection[] = parsed.sections.map((sec, sIdx) => ({
      id: `sec-parsed-${Date.now()}-${sIdx}`,
      label: sec.label,
      chords: sec.chords.map((tok, cIdx) =>
        makeChordCard(
          `ch-parsed-${Date.now()}-${sIdx}-${cIdx}`,
          tok.symbol,
          project.settings.tuning,
          project.settings.tuningPreset,
          { lyric: tok.lyric }
        )
      )
    }));

    applyVoiceLeadingToSections(
      newSections,
      project.settings.voiceLeadingMode,
      project.settings.tuning
    );

    if (title?.trim()) {
      project.meta.title = title.trim();
    }
    project.sections = newSections;
    selectedChordId = newSections[0]?.chords[0]?.id ?? null;
    persistActiveChart();
  }

  function removeChord(chordId: string) {
    for (const section of project.sections) {
      const idx = section.chords.findIndex((c) => c.id === chordId);
      if (idx !== -1) {
        pushUndoSnapshot();
        section.chords.splice(idx, 1);
        if (selectedChordId === chordId) {
          selectedChordId = project.sections.flatMap((s) => s.chords)[0]?.id ?? null;
        }
        persistActiveChart();
        return;
      }
    }
  }

  async function loadProjectById(projectId: string) {
    notifyBeforeProjectSwitch();
    const stored = await storageAdapter.loadChart(projectId);
    if (stored) {
      project = stored;
      selectedChordId = stored.sections[0]?.chords[0]?.id ?? null;
      workspaceTabsStore.openProjectTab(stored);
      return;
    }
    const builder = SAMPLE_BUILDERS[projectId];
    if (!builder) return;
    project = builder();
    selectedChordId = project.sections[0]?.chords[0]?.id ?? null;
    await storageAdapter.saveChart(project);
    workspaceTabsStore.openProjectTab(project);
  }

  function hydrateFromTabSnapshot(snapshot: ChartProject, nextSelectedChordId: string | null) {
    notifyBeforeProjectSwitch();
    project = JSON.parse(JSON.stringify(snapshot)) as ChartProject;
    selectedChordId = nextSelectedChordId ?? project.sections[0]?.chords[0]?.id ?? null;
    undoStack = [];
    redoStack = [];
  }

  function buildScratchpadProject(): ChartProject {
    const now = new Date().toISOString();
    const stdTuning: [string, string, string, string, string, string] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    return {
      schemaVersion: '1.0.0',
      meta: {
        id: `proj-scratch-${Date.now()}`,
        title: 'Scratchpad',
        artist: 'Original',
        bpm: 110,
        key: 'C major',
        timeSignature: '4/4',
        createdAt: now,
        updatedAt: now
      },
      settings: {
        gridColumns: 4,
        tuning: stdTuning,
        tuningPreset: 'standard',
        voiceLeadingMode: 'auto',
        ollamaEnabled: false,
        ollamaModel: 'llama3.2'
      },
      theoryContext: {
        keyCenter: 'C',
        defaultScaleFamily: 'major_mode',
        showAvoidNotes: false,
        showBarryHarrisRoles: false
      },
      sections: [
        {
          id: `sec-${Date.now()}`,
          label: 'A Section',
          chords: [
            makeChordCard(`ch-sc-1-${Date.now()}`, 'Cmaj7', stdTuning, 'standard'),
            makeChordCard(`ch-sc-2-${Date.now()}`, 'Am7', stdTuning, 'standard'),
            makeChordCard(`ch-sc-3-${Date.now()}`, 'Dm7', stdTuning, 'standard'),
            makeChordCard(`ch-sc-4-${Date.now()}`, 'G7', stdTuning, 'standard')
          ]
        }
      ]
    };
  }

  async function openFromSongRecord(record: SongProgressionRecord, targetKey?: string) {
    notifyBeforeProjectSwitch();
    const generated = generateChartFromSong(record, {
      targetKey: targetKey || undefined,
      tuningPreset: project.settings.tuningPreset,
      tuning: project.settings.tuning,
      voiceLeadingMode: project.settings.voiceLeadingMode
    });
    project = generated;
    selectedChordId = generated.sections[0]?.chords[0]?.id ?? null;
    undoStack = [];
    redoStack = [];
    workspaceTabsStore.openProjectTab(generated, 'chords', true);
    await storageAdapter.saveChart(generated);
    libraryStore.upsertProjectFromChart(generated, {
      folderId: 'folder-standards',
      tags: record.tags
    });
  }

  function insertProgressionRecord(
    record: ProgressionTemplate,
    targetKey?: string,
    sectionId?: string
  ) {
    const symbols = getTransposedProgressionChords(record, targetKey || undefined);
    if (symbols.length === 0) return;
    pushUndoSnapshot();
    if (project.sections.length === 0) {
      project.sections.push({
        id: sectionId || `sec-${Date.now()}`,
        label: record.title,
        chords: []
      });
    }
    const targetSection =
      (sectionId ? project.sections.find((s) => s.id === sectionId) : undefined) ??
      project.sections[0];
    const stamp = Date.now();
    const cards = symbols.map((sym, idx) =>
      makeChordCard(
        `ch-prog-${stamp}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        sym,
        project.settings.tuning,
        project.settings.tuningPreset
      )
    );
    targetSection.chords.push(...cards);
    selectedChordId = cards[0]?.id ?? selectedChordId;
    if (project.settings.voiceLeadingMode === 'auto') {
      void runVoiceLeadingPass();
    }
    persistActiveChart();
  }

  async function openFromProgressionRecord(record: ProgressionTemplate, targetKey?: string) {
    notifyBeforeProjectSwitch();
    const generated = generateChartFromProgression(record, {
      targetKey: targetKey || undefined,
      tuningPreset: project.settings.tuningPreset,
      tuning: project.settings.tuning,
      voiceLeadingMode: project.settings.voiceLeadingMode
    });
    project = generated;
    selectedChordId = generated.sections[0]?.chords[0]?.id ?? null;
    undoStack = [];
    redoStack = [];
    workspaceTabsStore.openProjectTab(generated, 'chords', true);
    await storageAdapter.saveChart(generated);
    libraryStore.upsertProjectFromChart(generated, {
      folderId: 'folder-practice',
      tags: record.tags
    });
  }

  function applySubstitution(chordId: string, suggestedSymbols: string[]) {
    if (suggestedSymbols.length === 0) return;
    for (const section of project.sections) {
      const idx = section.chords.findIndex((c) => c.id === chordId);
      if (idx === -1) continue;
      pushUndoSnapshot();
      const replacementCards = suggestedSymbols.map((sym, rIdx) =>
        makeChordCard(
          `ch-sub-${Date.now()}-${rIdx}`,
          sym,
          project.settings.tuning,
          project.settings.tuningPreset
        )
      );
      section.chords.splice(idx, 1, ...replacementCards);
      selectedChordId = replacementCards[0].id;
      void runVoiceLeadingPass();
      persistActiveChart();
      return;
    }
  }

  async function importChart(imported: ChartProject) {
    notifyBeforeProjectSwitch();
    project = imported;
    selectedChordId = imported.sections[0]?.chords[0]?.id ?? null;
    workspaceTabsStore.openProjectTab(imported);
    await storageAdapter.saveChart(imported);
    libraryStore.upsertProjectFromChart(imported);
  }

  async function createProject(options?: {
    title?: string;
    artist?: string;
    key?: string;
    bpm?: number;
    timeSignature?: string;
    tuningPreset?: TuningPresetId;
    folderId?: string | null;
    tags?: string[];
    template?: 'blank' | '251' | 'minor251' | 'turnaround' | 'blues12';
    viewMode?: WorkspaceViewMode;
  }) {
    notifyBeforeProjectSwitch();
    const now = new Date().toISOString();
    const preset = getTuningPreset(options?.tuningPreset ?? project.settings.tuningPreset ?? 'standard');
    const tuning = [...preset.strings] as [string, string, string, string, string, string];
    const keyLabel = options?.key?.trim() || 'C major';
    const keyCenter = keyLabel.split(/\s+/)[0] || 'C';
    const template = options?.template ?? 'blank';
    const sectionId = `sec-${Date.now()}`;

    const fresh: ChartProject = {
      schemaVersion: '1.0.0',
      meta: {
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: options?.title?.trim() || 'Untitled Project',
        artist: options?.artist?.trim() || 'Original',
        bpm: Math.max(40, Math.min(240, Math.round(options?.bpm ?? 110))),
        key: keyLabel,
        timeSignature: options?.timeSignature?.trim() || '4/4',
        createdAt: now,
        updatedAt: now
      },
      settings: {
        gridColumns: 4,
        tuning,
        tuningPreset: preset.id,
        voiceLeadingMode: 'auto',
        ollamaEnabled: false,
        ollamaModel: 'llama3.2'
      },
      theoryContext: {
        keyCenter,
        defaultScaleFamily: /minor|m$/i.test(keyLabel) ? 'melodic_minor' : 'major_mode',
        showAvoidNotes: false,
        showBarryHarrisRoles: false
      },
      sections: [
        {
          id: sectionId,
          label: 'A Section',
          chords: []
        }
      ]
    };

    project = fresh;
    selectedChordId = null;
    undoStack = [];
    redoStack = [];

    if (template !== 'blank') {
      insertStarterProgression(sectionId, template);
      undoStack = [];
      redoStack = [];
    }

    workspaceTabsStore.openProjectTab(project, options?.viewMode ?? 'chord_view', true);
    await storageAdapter.saveChart(project);
    libraryStore.upsertProjectFromChart(project, {
      folderId: options?.folderId ?? null,
      tags: options?.tags ?? []
    });
  }

  async function createNewChart(title = 'Untitled Chart') {
    await createProject({ title, template: '251' });
  }

  return {
    get project() { return project; },
    get allChords() { return allChords; },
    get totalChords() { return totalChords; },
    get selectedChordId() { return selectedChordId; },
    get selectedChord() { return selectedChord; },
    get tuningMode() { return tuningMode; },
    get tuningModalOpen() { return tuningModalOpen; },
    get canUndo() { return canUndo; },
    get canRedo() { return canRedo; },
    hydrateFromStorage,
    undo,
    redo,
    setGridColumns,
    setBpm,
    setTuningMode,
    openTuningModal,
    closeTuningModal,
    setTuningPreset,
    setVoiceLeadingMode,
    runVoiceLeadingPass,
    selectChord,
    moveSelectionBy,
    cycleVoicing,
    togglePinVoicing,
    duplicateChord,
    reorderChord,
    reorderChordAny,
    addChordToSection,
    addChordToActiveSection,
    replaceChordSymbol,
    shiftChord,
    moveChordToSection,
    addSection,
    renameSection,
    duplicateSection,
    moveSection,
    clearSection,
    removeSection,
    getDiatonicChordsForCurrentKey,
    insertStarterProgression,
    updateProjectMeta,
    renameProjectById,
    applyParsedTranscript,
    removeChord,
    loadProjectById,
    hydrateFromTabSnapshot,
    buildScratchpadProject,
    openFromSongRecord,
    insertProgressionRecord,
    openFromProgressionRecord,
    applySubstitution,
    importChart,
    createProject,
    createNewChart,
    registerBeforeProjectSwitch
  };
}

export const chartStore = createChartStore();

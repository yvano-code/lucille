import {
  guitarSynth,
  GUITAR_VOICE_PROFILES,
  type GuitarVoiceId,
  type MetronomeSoundId,
  type MetronomeSubdivision
} from '../engine/audioSynth';
import { getCompasById } from '../engine/compasEngine';
import {
  buildFingerstyleBar,
  type FingerstylePatternId
} from '../engine/fingerstyleEngine';
import { generateWalkingBassline, type WalkingBassNote } from '../engine/harmonyAnalyzer';
import { getVoicingMidiNotes } from '../engine/voicingEngine';
import { chartStore } from './chartStore.svelte';
import { uiStore } from './uiStore.svelte';
import type { ChordCardItem, ChordVoicing } from '../types/schema';

export type GroovePreset =
  | 'song_feel'
  | 'plain'
  | 'jazz_swing'
  | 'bossa_nova'
  | 'straight_comp'
  | 'arpeggio'
  | 'euclidean';

function resolveSongFeelGroove(
  title: string,
  timeSignature: string,
  compasId: string
): Exclude<GroovePreset, 'song_feel'> {
  if (compasId === 'flamenco_12') return 'straight_comp';
  const lower = title.toLowerCase();
  if (/bossa|ipanema|corcovado|desafinado|samba|wave|chega|mas que nada|orpheus/.test(lower)) {
    return 'bossa_nova';
  }
  if (/thrill|blues|stormy|shuffle/.test(lower)) return 'jazz_swing';
  if (timeSignature === '3/4' || timeSignature === '6/8') return 'straight_comp';
  if (/folk|modal|etude|house|canon|romance|alhambra/.test(lower)) return 'arpeggio';
  return 'jazz_swing';
}

interface ScheduledUiEvent {
  time: number;
  chordId: string | null;
  beat: number;
}

const AUDIO_PREFS_STORAGE_KEY = 'lucille_audio_prefs_v1';

interface PersistedAudioPrefs {
  countInBars: 0 | 1 | 2;
  loopEnabled: boolean;
  groove: GroovePreset;
  voice: GuitarVoiceId;
  fingerstylePattern: FingerstylePatternId;
  compasId: string;
  bassTrackEnabled: boolean;
  volume: number;
  warmth: number;
  isMuted: boolean;
  metroSound: MetronomeSoundId;
  metroSubdiv: MetronomeSubdivision;
  metroAccent: boolean;
  metroSyncWithSong: boolean;
  metroVolume: number;
}

function loadAudioPrefs(): PersistedAudioPrefs {
  const defaults: PersistedAudioPrefs = {
    countInBars: 1,
    loopEnabled: false,
    groove: 'song_feel',
    voice: guitarSynth.getVoice(),
    fingerstylePattern: 'song_auto',
    compasId: 'standard_4_4',
    bassTrackEnabled: false,
    volume: 0.8,
    warmth: 0.38,
    isMuted: false,
    metroSound: 'woodblock',
    metroSubdiv: 'quarter',
    metroAccent: true,
    metroSyncWithSong: false,
    metroVolume: 0.7
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedAudioPrefs>;
    const merged = { ...defaults, ...parsed };
    if (!GUITAR_VOICE_PROFILES[merged.voice]) {
      merged.voice = defaults.voice;
    }
    return merged;
  } catch {
    return defaults;
  }
}

function createAudioStore() {
  const initialPrefs = loadAudioPrefs();
  guitarSynth.setVoice(initialPrefs.voice);
  guitarSynth.setVolume(initialPrefs.volume);
  guitarSynth.setWarmth(initialPrefs.warmth);
  guitarSynth.setMuted(initialPrefs.isMuted);

  let isPlaying = $state(false);
  let activeChordId = $state<string | null>(null);
  let activeBeat = $state<number>(1);
  let countInBars = $state<0 | 1 | 2>(initialPrefs.countInBars);
  let loopEnabled = $state(initialPrefs.loopEnabled);
  let groove = $state<GroovePreset>(initialPrefs.groove);
  let voice = $state<GuitarVoiceId>(initialPrefs.voice);
  let fingerstylePattern = $state<FingerstylePatternId>(initialPrefs.fingerstylePattern);
  let compasId = $state(initialPrefs.compasId);
  let bassTrackEnabled = $state(initialPrefs.bassTrackEnabled);
  let euclideanSteps = $state<(0 | 1)[]>([1, 0, 0, 1, 0, 0, 1, 0]);
  let volume = $state(initialPrefs.volume);
  let warmth = $state(initialPrefs.warmth);
  let isMuted = $state(initialPrefs.isMuted);

  // Metronome state
  let metroIsRunning = $state(false);
  let metroBeat = $state(1);
  let metroSound = $state<MetronomeSoundId>(initialPrefs.metroSound);
  let metroSubdiv = $state<MetronomeSubdivision>(initialPrefs.metroSubdiv);
  let metroAccent = $state(initialPrefs.metroAccent);
  let metroSyncWithSong = $state(initialPrefs.metroSyncWithSong);
  let metroVolume = $state(initialPrefs.metroVolume);

  function persistAudioPrefs() {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedAudioPrefs = {
        countInBars,
        loopEnabled,
        groove,
        voice,
        fingerstylePattern,
        compasId,
        bassTrackEnabled,
        volume,
        warmth,
        isMuted,
        metroSound,
        metroSubdiv,
        metroAccent,
        metroSyncWithSong,
        metroVolume
      };
      localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  const activeCompas = $derived(getCompasById(compasId));

  let schedulerTimerId: number | null = null;
  let autoStopTimerId: number | null = null;
  let previewTimerIds = new Set<number>();
  let rafId: number | null = null;

  let nextNoteTime = 0;
  let currentStep = 0;
  let totalCountInBeats = 0;
  let pausedStep = $state<number | null>(null);
  let pausedChordId = $state<string | null>(null);
  let uiQueue: ScheduledUiEvent[] = [];
  let playGeneration = 0;
  let visibilityListenerAttached = false;

  let activeGetChords: (() => ChordCardItem[]) | null = null;
  let activeGetBpm: (() => number) | null = null;
  let activeGetTuning: (() => string[]) | null = null;

  // Standalone Metronome scheduler state
  let metroTimerId: number | null = null;
  let metroRafId: number | null = null;
  let metroNextNoteTime = 0;
  let metroStepIdx = 0;
  let metroGeneration = 0;
  let metroUiQueue: { time: number; beat: number }[] = [];
  let metroGetBpm: (() => number) | null = null;
  let tapHistory: number[] = [];

  function ensureVisibilityHandler() {
    if (typeof document === 'undefined' || visibilityListenerAttached) return;
    visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (isPlaying || metroIsRunning)) {
        void guitarSynth.ensureRunning().then(() => {
          const now = guitarSynth.getCurrentTime();
          if (isPlaying && nextNoteTime < now - 0.1) {
            nextNoteTime = now + 0.03;
          }
          if (metroIsRunning && metroNextNoteTime < now - 0.1) {
            metroNextNoteTime = now + 0.03;
          }
        });
      }
    });
  }

  function clearPreviewTimers() {
    if (typeof window === 'undefined') return;
    for (const id of previewTimerIds) {
      window.clearTimeout(id);
    }
    previewTimerIds.clear();
  }

  function clearTimers() {
    if (typeof window === 'undefined') return;
    if (schedulerTimerId !== null) {
      window.clearInterval(schedulerTimerId);
      schedulerTimerId = null;
    }
    if (autoStopTimerId !== null) {
      window.clearTimeout(autoStopTimerId);
      autoStopTimerId = null;
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearPreviewTimers();
  }

  function stopTransport() {
    playGeneration++;
    clearTimers();
    guitarSynth.stopAllNotes();
    isPlaying = false;
    activeChordId = null;
    activeBeat = 1;
    currentStep = 0;
    pausedStep = null;
    pausedChordId = null;
    uiQueue = [];
  }

  // Strictly prevent two charts/songs from overlapping when switching songs or tabs
  chartStore.registerBeforeProjectSwitch(() => {
    stopTransport();
  });

  function clearPausedPosition() {
    pausedStep = null;
    pausedChordId = null;
  }

  function scheduleSyncedClickWithSubdivs(time: number, beatInBar: number, beatDur: number) {
    const isDown = metroAccent && beatInBar === 1;
    guitarSynth.scheduleClick(time, isDown, {
      sound: metroSound,
      isSubdivision: false,
      volume: metroVolume
    });
    if (metroSubdiv === 'eighth') {
      guitarSynth.scheduleClick(time + beatDur * 0.5, false, {
        sound: metroSound,
        isSubdivision: true,
        volume: metroVolume
      });
    } else if (metroSubdiv === 'triplet') {
      guitarSynth.scheduleClick(time + beatDur / 3, false, {
        sound: metroSound,
        isSubdivision: true,
        volume: metroVolume
      });
      guitarSynth.scheduleClick(time + (beatDur * 2) / 3, false, {
        sound: metroSound,
        isSubdivision: true,
        volume: metroVolume
      });
    }
  }

  function scheduleBeat(
    stepIdx: number,
    time: number,
    chords: ChordCardItem[],
    tuning: string[],
    beatDur: number
  ) {
    const beatsPerBar = activeCompas.beatsPerBar;
    const isAccented = activeCompas.accentBeats.includes((stepIdx % beatsPerBar) + 1);

    // Count-in phase
    if (stepIdx < totalCountInBeats) {
      const beatInBar = (stepIdx % beatsPerBar) + 1;
      guitarSynth.scheduleClick(time, beatInBar === 1 || isAccented, {
        sound: metroSound,
        isSubdivision: false,
        volume: metroVolume
      });
      uiQueue.push({ time, chordId: null, beat: beatInBar });
      return;
    }

    const progBeat = stepIdx - totalCountInBeats;
    const totalBeats = chords.length * beatsPerBar;
    if (totalBeats === 0) return;

    const wrappedBeat = progBeat % totalBeats;
    const chordIdx = Math.floor(wrappedBeat / beatsPerBar);
    const beatInBar = (wrappedBeat % beatsPerBar) + 1;
    const card = chords[chordIdx];
    if (!card) return;

    uiQueue.push({ time, chordId: card.id, beat: beatInBar });

    if (metroSyncWithSong && !metroIsRunning) {
      scheduleSyncedClickWithSubdivs(time, beatInBar, beatDur);
    }

    if (bassTrackEnabled && beatInBar <= 4) {
      const walking: WalkingBassNote[] = generateWalkingBassline(chords, 'chromatic');
      const bassNote = walking.find((w) => w.chordId === card.id && w.beat === beatInBar);
      if (bassNote) {
        guitarSynth.scheduleNote(
          bassNote.midi,
          time,
          beatDur * 0.92,
          beatInBar === 1 ? 0.85 : 0.7,
          false
        );
      }
    }

    if (uiStore.fingerstyleEnabled) {
      if (beatInBar === 1) {
        const bar = buildFingerstyleBar(card, tuning, {
          keyLabel: chartStore.project.meta.key,
          keyCenter: chartStore.project.theoryContext.keyCenter,
          beatsPerBar,
          pattern: fingerstylePattern,
          title: chartStore.project.meta.title,
          compasId,
          timeSignature: chartStore.project.meta.timeSignature
        });
        for (const p of bar.plucks) {
          const offsetSec = Math.max(0, p.beat - 1) * beatDur;
          const durSec = Math.max(0.38, p.durationBeats * beatDur * 1.15);
          const vel = p.role === 'melody' ? 0.92 : p.role === 'bass' ? 0.78 : 0.52;
          guitarSynth.scheduleNote(p.midi, time + offsetSec, durSec, vel, p.role === 'melody');
        }
      }
      return;
    }

    const activeGroove: Exclude<GroovePreset, 'song_feel'> =
      groove === 'song_feel'
        ? resolveSongFeelGroove(
            chartStore.project.meta.title,
            chartStore.project.meta.timeSignature,
            compasId
          )
        : groove;

    if (activeGroove === 'plain') {
      if (beatInBar === 1) {
        guitarSynth.strumVoicing(card.voicing, tuning, {
          startTime: time,
          strumDelayMs: 24,
          direction: 'down',
          durationSec: Math.max(1.0, beatDur * beatsPerBar * 0.94),
          velocity: 0.82
        });
      }
      return;
    }

    if (compasId === 'flamenco_12' && isAccented) {
      guitarSynth.strumVoicing(card.voicing, tuning, {
        startTime: time,
        strumDelayMs: 14,
        direction: beatInBar === 12 ? 'up' : 'down',
        durationSec: beatDur * 1.35,
        velocity: 0.86
      });
      return;
    }

    if (compasId === 'pasodoble_2_4') {
      guitarSynth.strumVoicing(card.voicing, tuning, {
        startTime: time,
        strumDelayMs: 18,
        direction: beatInBar === 1 ? 'down' : 'up',
        durationSec: beatInBar === 1 ? beatDur * 0.9 : beatDur * 0.45,
        velocity: beatInBar === 1 ? 0.88 : 0.56
      });
      return;
    }

    if (activeGroove === 'euclidean') {
      const patLen = Math.max(1, euclideanSteps.length);
      const stepA = ((beatInBar - 1) * 2) % patLen;
      const stepB = (stepA + 1) % patLen;
      if (euclideanSteps[stepA] === 1) {
        guitarSynth.strumVoicing(card.voicing, tuning, {
          startTime: time,
          strumDelayMs: 20,
          direction: 'down',
          durationSec: beatDur * 0.85,
          velocity: 0.78
        });
      }
      if (euclideanSteps[stepB] === 1) {
        guitarSynth.strumVoicing(card.voicing, tuning, {
          startTime: time + beatDur * 0.5,
          strumDelayMs: 18,
          direction: 'up',
          durationSec: beatDur * 0.7,
          velocity: 0.62
        });
      }
      return;
    }

    if (activeGroove === 'arpeggio') {
      const midis = getVoicingMidiNotes(card.voicing, tuning);
      if (midis.length > 0) {
        const note = midis[(beatInBar - 1) % midis.length];
        guitarSynth.scheduleNote(note, time, beatDur * 1.4, beatInBar === 1 ? 0.85 : 0.68, true);
      }
      return;
    }

    if (activeGroove === 'jazz_swing') {
      if (beatInBar === 1) {
        guitarSynth.strumVoicing(card.voicing, tuning, {
          startTime: time,
          strumDelayMs: 24,
          direction: 'down',
          durationSec: beatDur * 1.45,
          velocity: 0.82
        });
      } else if (beatInBar === 3) {
        const swingOffset = beatDur * 0.62;
        guitarSynth.strumVoicing(card.voicing, tuning, {
          startTime: time + swingOffset,
          strumDelayMs: 20,
          direction: 'up',
          durationSec: beatDur * 0.9,
          velocity: 0.62
        });
      }
      return;
    }

    if (activeGroove === 'bossa_nova') {
      if (beatInBar === 1) {
        guitarSynth.strumVoicing(card.voicing, tuning, {
          startTime: time,
          strumDelayMs: 18,
          direction: 'down',
          durationSec: beatDur * 1.2,
          velocity: 0.78
        });
      } else if (beatInBar === 2 || beatInBar === 4) {
        guitarSynth.strumVoicing(card.voicing, tuning, {
          startTime: time + beatDur * 0.5,
          strumDelayMs: 16,
          direction: 'up',
          durationSec: beatDur * 0.75,
          velocity: 0.58
        });
      }
      return;
    }

    // straight_comp
    if (beatInBar === 1 || beatInBar === 3) {
      guitarSynth.strumVoicing(card.voicing, tuning, {
        startTime: time,
        strumDelayMs: 26,
        direction: beatInBar === 1 ? 'down' : 'up',
        durationSec: beatDur * 1.7,
        velocity: beatInBar === 1 ? 0.82 : 0.66
      });
    }
  }

  function runSchedulerTick() {
    if (!isPlaying || !activeGetChords || !activeGetBpm || !activeGetTuning) return;
    const chords = activeGetChords();
    if (chords.length === 0) {
      stopTransport();
      return;
    }

    const bpm = Math.max(40, Math.min(240, activeGetBpm()));
    const beatDur = 60 / bpm / activeCompas.subdivisionRate;
    const tuning = activeGetTuning();
    const now = guitarSynth.getCurrentTime();
    const scheduleAheadSec = 0.12;

    while (nextNoteTime < now + scheduleAheadSec) {
      const progBeat = currentStep - totalCountInBeats;
      const totalProgBeats = chords.length * activeCompas.beatsPerBar;
      if (!loopEnabled && progBeat >= totalProgBeats) {
        const remainingMs = Math.max(50, (nextNoteTime - now) * 1000);
        if (autoStopTimerId !== null && typeof window !== 'undefined') {
          window.clearTimeout(autoStopTimerId);
        }
        autoStopTimerId = window.setTimeout(() => {
          autoStopTimerId = null;
          if (isPlaying && !loopEnabled) stopTransport();
        }, remainingMs);
        if (schedulerTimerId !== null) {
          window.clearInterval(schedulerTimerId);
          schedulerTimerId = null;
        }
        break;
      }

      scheduleBeat(currentStep, nextNoteTime, chords, tuning, beatDur);
      nextNoteTime += beatDur;
      currentStep++;
    }
  }

  function runUiSyncLoop() {
    if (!isPlaying || typeof window === 'undefined') return;
    const now = guitarSynth.getCurrentTime();
    while (uiQueue.length > 0 && uiQueue[0].time <= now + 0.015) {
      const ev = uiQueue.shift();
      if (ev) {
        activeChordId = ev.chordId;
        activeBeat = ev.beat;
      }
    }
    rafId = window.requestAnimationFrame(runUiSyncLoop);
  }

  function startSchedulerLoops() {
    nextNoteTime = guitarSynth.getCurrentTime() + 0.03;
    runSchedulerTick();
    schedulerTimerId = window.setInterval(runSchedulerTick, 25);
    rafId = window.requestAnimationFrame(runUiSyncLoop);
  }

  function togglePlay(
    getChords: () => ChordCardItem[],
    getBpm: () => number,
    getTuning: () => string[],
    startChordId?: string | null
  ) {
    ensureVisibilityHandler();

    if (isPlaying) {
      playGeneration++;
      clearTimers();
      guitarSynth.stopAllNotes();
      isPlaying = false;
      pausedChordId = activeChordId;
      if (pausedChordId) {
        const chords = getChords();
        const idx = chords.findIndex((c) => c.id === pausedChordId);
        pausedStep = idx >= 0 ? idx * activeCompas.beatsPerBar : null;
      } else {
        pausedStep = Math.max(0, currentStep - totalCountInBeats);
      }
      return;
    }

    const chords = getChords();
    if (chords.length === 0 || typeof window === 'undefined') return;

    // Stop any ringing preview/chord notes so song playback starts clean
    clearPreviewTimers();
    guitarSynth.stopAllNotes();

    // If metronome sync-with-song is active, hand click ownership to the transport clock
    if (metroSyncWithSong && metroIsRunning) {
      stopMetronome();
    }

    activeGetChords = getChords;
    activeGetBpm = getBpm;
    activeGetTuning = getTuning;

    if (pausedStep !== null) {
      totalCountInBeats = 0;
      currentStep = pausedStep;
      pausedStep = null;
      pausedChordId = null;
    } else {
      const startIdx = startChordId ? chords.findIndex((c) => c.id === startChordId) : -1;
      if (startIdx > 0) {
        totalCountInBeats = 0;
        currentStep = startIdx * activeCompas.beatsPerBar;
      } else {
        totalCountInBeats = countInBars * activeCompas.beatsPerBar;
        currentStep = 0;
      }
    }

    uiQueue = [];
    guitarSynth.unlockSync();
    const myGen = ++playGeneration;
    isPlaying = true;

    if (guitarSynth.isRunning()) {
      startSchedulerLoops();
    } else {
      void guitarSynth.ensureRunning().then(() => {
        if (!isPlaying || playGeneration !== myGen) return;
        startSchedulerLoops();
      });
    }
  }

  function jumpToChord(chordId: string, getChords?: () => ChordCardItem[]) {
    const chords = getChords ? getChords() : activeGetChords?.() ?? [];
    const idx = chords.findIndex((c) => c.id === chordId);
    if (idx < 0 || !isPlaying) return;

    guitarSynth.stopAllNotes();
    pausedStep = null;
    pausedChordId = null;
    currentStep = totalCountInBeats + idx * activeCompas.beatsPerBar;
    uiQueue = [];
    nextNoteTime = guitarSynth.getCurrentTime() + 0.02;
    activeChordId = chordId;
    activeBeat = 1;
    runSchedulerTick();
  }

  function playFromChord(
    chordId: string,
    getChords: () => ChordCardItem[],
    getBpm: () => number,
    getTuning: () => string[]
  ) {
    pausedStep = null;
    pausedChordId = null;
    if (isPlaying) {
      activeGetChords = getChords;
      activeGetBpm = getBpm;
      activeGetTuning = getTuning;
      jumpToChord(chordId, getChords);
      return;
    }
    togglePlay(getChords, getBpm, getTuning, chordId);
  }

  function triggerPreviewChord(chordId: string, voicing: ChordVoicing, tuning: string[]) {
    if (isPlaying) stopTransport();
    clearPreviewTimers();
    pausedStep = null;
    pausedChordId = null;
    guitarSynth.strumVoicing(voicing, tuning, {
      strumDelayMs: 26,
      direction: 'down',
      stopPrevious: true
    });
    activeChordId = chordId;
    if (!isPlaying && typeof window !== 'undefined') {
      const tid = window.setTimeout(() => {
        previewTimerIds.delete(tid);
        if (!isPlaying && activeChordId === chordId) {
          activeChordId = null;
        }
      }, 650);
      previewTimerIds.add(tid);
    }
  }

  function triggerPreviewFingerstyle(card: ChordCardItem, tuning: string[], bpm = 110) {
    if (isPlaying) stopTransport();
    clearPreviewTimers();
    guitarSynth.stopAllNotes();
    pausedStep = null;
    pausedChordId = null;

    const beatDur = 60 / Math.max(40, Math.min(240, bpm));
    const beatsPerBar = activeCompas.beatsPerBar;
    const bar = buildFingerstyleBar(card, tuning, {
      keyLabel: chartStore.project.meta.key,
      keyCenter: chartStore.project.theoryContext.keyCenter,
      beatsPerBar,
      pattern: fingerstylePattern,
      title: chartStore.project.meta.title,
      compasId,
      timeSignature: chartStore.project.meta.timeSignature
    });
    const schedule = (baseTime: number) => {
      for (const p of bar.plucks) {
        const offsetSec = Math.max(0, p.beat - 1) * beatDur;
        const durSec = Math.max(0.42, p.durationBeats * beatDur * 1.15);
        const vel = p.role === 'melody' ? 0.92 : p.role === 'bass' ? 0.78 : 0.54;
        guitarSynth.scheduleNote(p.midi, baseTime + offsetSec, durSec, vel, p.role === 'melody');
      }
    };
    guitarSynth.unlockSync();
    if (guitarSynth.isRunning()) {
      schedule(guitarSynth.getCurrentTime() + 0.015);
    } else {
      void guitarSynth.ensureRunning().then((ctx) => {
        if (ctx) schedule(ctx.currentTime + 0.015);
      });
    }
    activeChordId = card.id;
    if (!isPlaying && typeof window !== 'undefined') {
      const tid = window.setTimeout(() => {
        previewTimerIds.delete(tid);
        if (!isPlaying && activeChordId === card.id) {
          activeChordId = null;
        }
      }, Math.round(beatsPerBar * beatDur * 1000));
      previewTimerIds.add(tid);
    }
  }

  // Standalone Metronome Scheduler
  function runMetronomeTick() {
    if (!metroIsRunning || !metroGetBpm) return;
    const bpm = Math.max(40, Math.min(240, metroGetBpm()));
    const beatsPerBar = activeCompas.beatsPerBar || 4;
    const subPerBeat = metroSubdiv === 'triplet' ? 3 : metroSubdiv === 'eighth' ? 2 : 1;
    const subDur = 60 / bpm / subPerBeat;
    const now = guitarSynth.getCurrentTime();

    while (metroNextNoteTime < now + 0.12) {
      const beatIdx = Math.floor(metroStepIdx / subPerBeat) % beatsPerBar;
      const isMainBeat = metroStepIdx % subPerBeat === 0;
      const isDownbeat = isMainBeat && beatIdx === 0;

      guitarSynth.scheduleClick(metroNextNoteTime, isDownbeat && metroAccent, {
        sound: metroSound,
        isSubdivision: !isMainBeat,
        volume: metroVolume
      });

      if (isMainBeat) {
        metroUiQueue.push({ time: metroNextNoteTime, beat: beatIdx + 1 });
      }
      metroNextNoteTime += subDur;
      metroStepIdx++;
    }
  }

  function runMetronomeUiLoop() {
    if (!metroIsRunning || typeof window === 'undefined') return;
    const now = guitarSynth.getCurrentTime();
    while (metroUiQueue.length > 0 && metroUiQueue[0].time <= now + 0.015) {
      const ev = metroUiQueue.shift();
      if (ev) metroBeat = ev.beat;
    }
    metroRafId = window.requestAnimationFrame(runMetronomeUiLoop);
  }

  function startMetronome(getBpm: () => number) {
    ensureVisibilityHandler();
    stopMetronome();
    if (typeof window === 'undefined') return;
    metroGetBpm = getBpm;
    metroStepIdx = 0;
    metroBeat = 1;
    metroUiQueue = [];
    guitarSynth.unlockSync();
    const myGen = ++metroGeneration;
    metroIsRunning = true;

    const begin = () => {
      if (!metroIsRunning || metroGeneration !== myGen) return;
      metroNextNoteTime = guitarSynth.getCurrentTime() + 0.03;
      runMetronomeTick();
      metroTimerId = window.setInterval(runMetronomeTick, 25);
      metroRafId = window.requestAnimationFrame(runMetronomeUiLoop);
    };

    if (guitarSynth.isRunning()) {
      begin();
    } else {
      void guitarSynth.ensureRunning().then(begin);
    }
  }

  function stopMetronome() {
    metroGeneration++;
    metroIsRunning = false;
    metroBeat = 1;
    metroUiQueue = [];
    if (typeof window !== 'undefined') {
      if (metroTimerId !== null) {
        window.clearInterval(metroTimerId);
        metroTimerId = null;
      }
      if (metroRafId !== null) {
        window.cancelAnimationFrame(metroRafId);
        metroRafId = null;
      }
    }
  }

  function toggleMetronome(getBpm: () => number) {
    if (metroIsRunning) stopMetronome();
    else startMetronome(getBpm);
  }

  function recordTapTempo(onBpmCalculated: (bpm: number) => void) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (tapHistory.length > 0 && now - tapHistory[tapHistory.length - 1] > 2000) {
      tapHistory = [];
    }
    tapHistory.push(now);
    if (tapHistory.length >= 2) {
      const recent = tapHistory.slice(-5);
      const avgMs = (recent[recent.length - 1] - recent[0]) / (recent.length - 1);
      if (avgMs >= 250 && avgMs <= 1600) {
        const nextBpm = Math.max(40, Math.min(240, Math.round(60000 / avgMs)));
        onBpmCalculated(nextBpm);
      }
    }
  }

  function setCountInBars(bars: 0 | 1 | 2) {
    countInBars = bars;
    persistAudioPrefs();
  }

  function toggleLoop() {
    loopEnabled = !loopEnabled;
    persistAudioPrefs();
  }

  function setGroove(next: GroovePreset) {
    groove = next;
    persistAudioPrefs();
  }

  function setVoice(next: GuitarVoiceId) {
    voice = next;
    guitarSynth.setVoice(next);
    persistAudioPrefs();
  }

  function setFingerstylePattern(next: FingerstylePatternId) {
    fingerstylePattern = next;
    persistAudioPrefs();
  }

  function setCompasId(id: string) {
    compasId = id;
    persistAudioPrefs();
  }

  function toggleBassTrack() {
    bassTrackEnabled = !bassTrackEnabled;
    persistAudioPrefs();
  }

  function setEuclideanSteps(steps: (0 | 1)[]) {
    if (steps.length > 0) {
      euclideanSteps = [...steps];
    }
  }

  function setVolume(next: number) {
    volume = Math.max(0, Math.min(1, next));
    guitarSynth.setVolume(volume);
    persistAudioPrefs();
  }

  function setWarmth(next: number) {
    warmth = Math.max(0, Math.min(1, next));
    guitarSynth.setWarmth(warmth);
    persistAudioPrefs();
  }

  function toggleMute() {
    isMuted = !isMuted;
    guitarSynth.setMuted(isMuted);
    persistAudioPrefs();
  }

  function setMetroSound(next: MetronomeSoundId) {
    metroSound = next;
    persistAudioPrefs();
  }

  function setMetroSubdiv(next: MetronomeSubdivision) {
    metroSubdiv = next;
    persistAudioPrefs();
  }

  function toggleMetroAccent() {
    metroAccent = !metroAccent;
    persistAudioPrefs();
  }

  function toggleMetroSyncWithSong() {
    metroSyncWithSong = !metroSyncWithSong;
    persistAudioPrefs();
  }

  function setMetroVolume(next: number) {
    metroVolume = Math.max(0, Math.min(1, next));
    persistAudioPrefs();
  }

  return {
    get isPlaying() { return isPlaying; },
    get activeChordId() { return activeChordId; },
    get pausedChordId() { return pausedChordId; },
    get canResume() { return !isPlaying && pausedStep !== null; },
    get activeBeat() { return activeBeat; },
    get countInBars() { return countInBars; },
    get loopEnabled() { return loopEnabled; },
    get groove() { return groove; },
    get voice() { return voice; },
    get fingerstylePattern() { return fingerstylePattern; },
    get compasId() { return compasId; },
    get activeCompas() { return activeCompas; },
    get bassTrackEnabled() { return bassTrackEnabled; },
    get euclideanSteps() { return euclideanSteps; },
    get volume() { return volume; },
    get warmth() { return warmth; },
    get isMuted() { return isMuted; },
    get metroIsRunning() { return metroIsRunning; },
    get metroBeat() { return metroBeat; },
    get metroSound() { return metroSound; },
    get metroSubdiv() { return metroSubdiv; },
    get metroAccent() { return metroAccent; },
    get metroSyncWithSong() { return metroSyncWithSong; },
    get metroVolume() { return metroVolume; },
    togglePlay,
    playFromChord,
    jumpToChord,
    stopTransport,
    clearPausedPosition,
    triggerPreviewChord,
    triggerPreviewFingerstyle,
    startMetronome,
    stopMetronome,
    toggleMetronome,
    recordTapTempo,
    setCountInBars,
    toggleLoop,
    setGroove,
    setVoice,
    setFingerstylePattern,
    setCompasId,
    toggleBassTrack,
    setEuclideanSteps,
    setVolume,
    setWarmth,
    toggleMute,
    setMetroSound,
    setMetroSubdiv,
    toggleMetroAccent,
    toggleMetroSyncWithSong,
    setMetroVolume
  };
}

export const audioStore = createAudioStore();

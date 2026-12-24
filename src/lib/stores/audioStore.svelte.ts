import { guitarSynth, type GuitarVoiceId } from '../engine/audioSynth';
import { getCompasById } from '../engine/compasEngine';
import { buildFingerstyleBar } from '../engine/fingerstyleEngine';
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
  if (/bossa|ipanema|corcovado|desafinado|samba|wave/.test(lower)) return 'bossa_nova';
  if (/thrill|blues|stormy|shuffle/.test(lower)) return 'jazz_swing';
  if (timeSignature === '3/4' || timeSignature === '6/8') return 'straight_comp';
  if (/folk|modal|etude|house|canon/.test(lower)) return 'arpeggio';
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
  compasId: string;
  bassTrackEnabled: boolean;
  volume: number;
  isMuted: boolean;
}

function loadAudioPrefs(): PersistedAudioPrefs {
  const defaults: PersistedAudioPrefs = {
    countInBars: 1,
    loopEnabled: false,
    groove: 'song_feel',
    voice: guitarSynth.getVoice(),
    compasId: 'standard_4_4',
    bassTrackEnabled: false,
    volume: 0.8,
    isMuted: false
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<PersistedAudioPrefs>) };
  } catch {
    return defaults;
  }
}

function createAudioStore() {
  const initialPrefs = loadAudioPrefs();
  guitarSynth.setVoice(initialPrefs.voice);
  guitarSynth.setVolume(initialPrefs.volume);
  guitarSynth.setMuted(initialPrefs.isMuted);

  let isPlaying = $state(false);
  let activeChordId = $state<string | null>(null);
  let activeBeat = $state<number>(1);
  let countInBars = $state<0 | 1 | 2>(initialPrefs.countInBars);
  let loopEnabled = $state(initialPrefs.loopEnabled);
  let groove = $state<GroovePreset>(initialPrefs.groove);
  let voice = $state<GuitarVoiceId>(initialPrefs.voice);
  let compasId = $state(initialPrefs.compasId);
  let bassTrackEnabled = $state(initialPrefs.bassTrackEnabled);
  let euclideanSteps = $state<(0 | 1)[]>([1, 0, 0, 1, 0, 0, 1, 0]);
  let volume = $state(initialPrefs.volume);
  let isMuted = $state(initialPrefs.isMuted);

  function persistAudioPrefs() {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedAudioPrefs = {
        countInBars,
        loopEnabled,
        groove,
        voice,
        compasId,
        bassTrackEnabled,
        volume,
        isMuted
      };
      localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  const activeCompas = $derived(getCompasById(compasId));

  let schedulerTimerId: number | null = null;
  let rafId: number | null = null;

  let nextNoteTime = 0;
  let currentStep = 0; // 1 beat = 1 step (or half-beat subdivision for grooves)
  let totalCountInBeats = 0;
  let pausedStep = $state<number | null>(null);
  let pausedChordId = $state<string | null>(null);
  let uiQueue: ScheduledUiEvent[] = [];
  let playGeneration = 0;
  let visibilityListenerAttached = false;

  let activeGetChords: (() => ChordCardItem[]) | null = null;
  let activeGetBpm: (() => number) | null = null;
  let activeGetTuning: (() => string[]) | null = null;

  function ensureVisibilityHandler() {
    if (typeof document === 'undefined' || visibilityListenerAttached) return;
    visibilityListenerAttached = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isPlaying) {
        void guitarSynth.ensureRunning().then(() => {
          if (!isPlaying) return;
          const now = guitarSynth.getCurrentTime();
          if (nextNoteTime < now - 0.1) {
            nextNoteTime = now + 0.03;
          }
        });
      }
    });
  }

  function clearTimers() {
    if (typeof window === 'undefined') return;
    if (schedulerTimerId !== null) {
      window.clearInterval(schedulerTimerId);
      schedulerTimerId = null;
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function stopTransport() {
    playGeneration++;
    clearTimers();
    isPlaying = false;
    activeChordId = null;
    activeBeat = 1;
    currentStep = 0;
    pausedStep = null;
    pausedChordId = null;
    uiQueue = [];
  }

  function clearPausedPosition() {
    pausedStep = null;
    pausedChordId = null;
  }

  function scheduleBeat(stepIdx: number, time: number, chords: ChordCardItem[], tuning: string[], beatDur: number) {
    const beatsPerBar = activeCompas.beatsPerBar;
    const isAccented = activeCompas.accentBeats.includes((stepIdx % beatsPerBar) + 1);

    // Count-in phase
    if (stepIdx < totalCountInBeats) {
      const beatInBar = (stepIdx % beatsPerBar) + 1;
      guitarSynth.scheduleClick(time, beatInBar === 1 || isAccented);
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

    if (bassTrackEnabled && beatInBar <= 4) {
      const walking: WalkingBassNote[] = generateWalkingBassline(chords, 'chromatic');
      const bassNote = walking.find((w) => w.chordId === card.id && w.beat === beatInBar);
      if (bassNote) {
        guitarSynth.scheduleNote(bassNote.midi, time, beatDur * 0.92, beatInBar === 1 ? 0.85 : 0.7);
      }
    }

    if (uiStore.fingerstyleEnabled) {
      if (beatInBar === 1) {
        const bar = buildFingerstyleBar(card, tuning, {
          keyLabel: chartStore.project.meta.key,
          keyCenter: chartStore.project.theoryContext.keyCenter,
          beatsPerBar
        });
        for (const p of bar.plucks) {
          const offsetSec = Math.max(0, p.beat - 1) * beatDur;
          const durSec = Math.max(0.35, p.durationBeats * beatDur * 1.15);
          const vel = p.role === 'melody' ? 0.88 : p.role === 'bass' ? 0.78 : 0.52;
          guitarSynth.scheduleNote(p.midi, time + offsetSec, durSec, vel);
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
        strumDelayMs: 14, // Rapid rasgueado spread on 3, 6, 8, 10, 12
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
        guitarSynth.scheduleNote(note, time, beatDur * 1.4, beatInBar === 1 ? 0.85 : 0.68);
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
        // Charleston / 2-and-4 jazz comp anticipation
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
        // Schedule automatic stop once the final scheduled beat finishes
        const remainingMs = Math.max(50, (nextNoteTime - now) * 1000);
        window.setTimeout(() => {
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
    pausedStep = null;
    pausedChordId = null;
    guitarSynth.strumVoicing(voicing, tuning, { strumDelayMs: 28, direction: 'down' });
    activeChordId = chordId;
    if (!isPlaying && typeof window !== 'undefined') {
      window.setTimeout(() => {
        if (!isPlaying && activeChordId === chordId) {
          activeChordId = null;
        }
      }, 650);
    }
  }

  function triggerPreviewFingerstyle(card: ChordCardItem, tuning: string[], bpm = 110) {
    pausedStep = null;
    pausedChordId = null;
    const beatDur = 60 / Math.max(40, Math.min(240, bpm));
    const beatsPerBar = activeCompas.beatsPerBar;
    const bar = buildFingerstyleBar(card, tuning, {
      keyLabel: chartStore.project.meta.key,
      keyCenter: chartStore.project.theoryContext.keyCenter,
      beatsPerBar
    });
    const schedule = (baseTime: number) => {
      for (const p of bar.plucks) {
        const offsetSec = Math.max(0, p.beat - 1) * beatDur;
        const durSec = Math.max(0.4, p.durationBeats * beatDur * 1.15);
        const vel = p.role === 'melody' ? 0.88 : p.role === 'bass' ? 0.78 : 0.54;
        guitarSynth.scheduleNote(p.midi, baseTime + offsetSec, durSec, vel);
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
      window.setTimeout(() => {
        if (!isPlaying && activeChordId === card.id) {
          activeChordId = null;
        }
      }, Math.round(beatsPerBar * beatDur * 1000));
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

  function toggleMute() {
    isMuted = !isMuted;
    guitarSynth.setMuted(isMuted);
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
    get compasId() { return compasId; },
    get activeCompas() { return activeCompas; },
    get bassTrackEnabled() { return bassTrackEnabled; },
    get euclideanSteps() { return euclideanSteps; },
    get volume() { return volume; },
    get isMuted() { return isMuted; },
    togglePlay,
    playFromChord,
    jumpToChord,
    stopTransport,
    clearPausedPosition,
    triggerPreviewChord,
    triggerPreviewFingerstyle,
    setCountInBars,
    toggleLoop,
    setGroove,
    setVoice,
    setCompasId,
    toggleBassTrack,
    setEuclideanSteps,
    setVolume,
    toggleMute
  };
}

export const audioStore = createAudioStore();

import { Note } from 'tonal';
import type { ChordVoicing } from '../types/schema';
import { getVoicingMidiNotes } from './voicingEngine';

export type GuitarVoiceId = 'lucille_archtop' | 'classical_nylon' | 'steel_acoustic';

export interface GuitarVoiceProfile {
  id: GuitarVoiceId;
  label: string;
  bodyCutoffHz: number;
  lowMidBoostDb: number;
  lowMidFreqHz: number;
  excitationBrightness: number;
  baseDecay: number;
  sampleBaseUrl: string;
}

export const GUITAR_VOICE_PROFILES: Record<GuitarVoiceId, GuitarVoiceProfile> = {
  lucille_archtop: {
    id: 'lucille_archtop',
    label: 'Lucille Archtop',
    bodyCutoffHz: 2150,
    lowMidBoostDb: 2.8,
    lowMidFreqHz: 260,
    excitationBrightness: 0.46,
    baseDecay: 0.9956,
    sampleBaseUrl: '/samples/lucille_archtop'
  },
  classical_nylon: {
    id: 'classical_nylon',
    label: 'Classical Nylon',
    bodyCutoffHz: 1800,
    lowMidBoostDb: 2.0,
    lowMidFreqHz: 210,
    excitationBrightness: 0.34,
    baseDecay: 0.9922,
    sampleBaseUrl: '/samples/classical_nylon'
  },
  steel_acoustic: {
    id: 'steel_acoustic',
    label: 'Steel Acoustic',
    bodyCutoffHz: 4200,
    lowMidBoostDb: 1.5,
    lowMidFreqHz: 170,
    excitationBrightness: 0.78,
    baseDecay: 0.9946,
    sampleBaseUrl: '/samples/steel_acoustic'
  }
};

interface SampleZone {
  rootMidi: number;
  minMidi: number;
  maxMidi: number;
  url: string;
  buffer?: AudioBuffer;
}

/**
 * Offline Web Audio API Guitar Synthesizer + Multi-Sampled Voice Loader (TRD Section 3.2.F & 3.9).
 * Supports bundled local multi-sampled guitar packs (`/samples/<voice>/manifest.json`)
 * with zero-latency per-voice Karplus-Strong physical modeling + body-EQ fallback.
 */
class GuitarSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bodyResonance: BiquadFilterNode | null = null;
  private bodyFilter: BiquadFilterNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private sampleZones = new Map<GuitarVoiceId, SampleZone[]>();
  private sampleLoadAttempted = new Set<GuitarVoiceId>();
  private voice: GuitarVoiceId = 'lucille_archtop';
  private volume = 0.8;
  private muted = false;
  private silentUnlocked = false;
  private gestureListenersAttached = false;
  private resumingPromise: Promise<AudioContext | null> | null = null;

  constructor() {
    this.attachGestureUnlock();
  }

  public setAudioSession(type: 'playback' | 'play-and-record'): void {
    if (typeof navigator === 'undefined') return;
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== type) {
        nav.audioSession.type = type;
      }
    } catch {
      // Ignore on browsers without navigator.audioSession
    }
  }

  private attachGestureUnlock(): void {
    if (typeof window === 'undefined' || this.gestureListenersAttached) return;
    this.gestureListenersAttached = true;
    const onGesture = () => {
      if (!this.ctx || this.ctx.state !== 'running') {
        this.unlockSync();
      }
    };
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });
  }

  private buildAudioGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;

    const profile = GUITAR_VOICE_PROFILES[this.voice];
    this.bodyResonance = ctx.createBiquadFilter();
    this.bodyResonance.type = 'peaking';
    this.bodyResonance.frequency.value = profile.lowMidFreqHz;
    this.bodyResonance.Q.value = 1.1;
    this.bodyResonance.gain.value = profile.lowMidBoostDb;

    this.bodyFilter = ctx.createBiquadFilter();
    this.bodyFilter.type = 'lowpass';
    this.bodyFilter.frequency.value = profile.bodyCutoffHz;
    this.bodyFilter.Q.value = 0.72;

    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3;
    this.limiter.knee.value = 4;
    this.limiter.ratio.value = 12;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.08;

    this.bodyResonance.connect(this.bodyFilter);
    this.bodyFilter.connect(this.masterGain);
    this.masterGain.connect(this.limiter);
    this.limiter.connect(ctx.destination);
  }

  private playSilentUnlockPulse(ctx: AudioContext): void {
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.onended = () => {
        try {
          src.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      };
      src.start(0);
    } catch {
      // Ignore if context is not yet writable
    }
  }

  private resetContext(): AudioContext | null {
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignore close errors
      }
    }
    this.ctx = null;
    this.masterGain = null;
    this.bodyResonance = null;
    this.bodyFilter = null;
    this.limiter = null;
    this.silentUnlocked = false;
    this.bufferCache.clear();
    this.sampleZones.clear();
    this.sampleLoadAttempted.clear();
    return this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.setAudioSession('playback');

    if (this.ctx && (this.ctx.state as string) === 'closed') {
      this.ctx = null;
      this.bufferCache.clear();
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();
      this.silentUnlocked = false;
      this.buildAudioGraph(this.ctx);

      this.ctx.addEventListener?.('statechange', () => {
        if (this.ctx && this.ctx.state !== 'running') {
          this.silentUnlocked = false;
        }
      });
    }

    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  public unlockSync(): AudioContext | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state !== 'running' || !this.silentUnlocked) {
      void ctx.resume().catch(() => {});
      this.playSilentUnlockPulse(ctx);
      this.silentUnlocked = true;
    }
    return ctx;
  }

  public async ensureRunning(): Promise<AudioContext | null> {
    const ctx = this.unlockSync();
    if (!ctx) return null;
    if (ctx.state === 'running') return ctx;

    if (this.resumingPromise) return this.resumingPromise;

    this.resumingPromise = (async () => {
      try {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise<void>((resolve) => setTimeout(resolve, 350))
        ]);
        if ((ctx.state as string) === 'running') {
          this.playSilentUnlockPulse(ctx);
          return ctx;
        }
        // Recover from stuck iOS 'interrupted' or dead AudioContext
        const fresh = this.resetContext();
        if (!fresh) return null;
        this.playSilentUnlockPulse(fresh);
        await Promise.race([
          fresh.resume().catch(() => {}),
          new Promise<void>((resolve) => setTimeout(resolve, 350))
        ]);
        return fresh;
      } finally {
        this.resumingPromise = null;
      }
    })();

    return this.resumingPromise;
  }

  public getVoice(): GuitarVoiceId {
    return this.voice;
  }

  public setVoice(nextVoice: GuitarVoiceId): void {
    this.voice = nextVoice;
    const profile = GUITAR_VOICE_PROFILES[nextVoice];
    if (this.ctx && this.bodyFilter && this.bodyResonance) {
      this.bodyFilter.frequency.setTargetAtTime(profile.bodyCutoffHz, this.ctx.currentTime, 0.025);
      this.bodyResonance.frequency.setTargetAtTime(profile.lowMidFreqHz, this.ctx.currentTime, 0.025);
      this.bodyResonance.gain.setTargetAtTime(profile.lowMidBoostDb, this.ctx.currentTime, 0.025);
    }
    void this.preloadVoiceSamples(nextVoice);
  }

  public async preloadVoiceSamples(voiceId: GuitarVoiceId): Promise<void> {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    if (this.sampleLoadAttempted.has(voiceId)) return;
    this.sampleLoadAttempted.add(voiceId);

    const profile = GUITAR_VOICE_PROFILES[voiceId];
    try {
      const res = await fetch(`${profile.sampleBaseUrl}/manifest.json`);
      if (!res.ok) return;
      const manifest = (await res.json()) as {
        zones?: { rootMidi: number; minMidi: number; maxMidi: number; file: string }[];
      };
      if (!Array.isArray(manifest.zones) || manifest.zones.length === 0) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const loaded: SampleZone[] = [];
      for (const z of manifest.zones) {
        const url = `${profile.sampleBaseUrl}/${z.file}`;
        const audioRes = await fetch(url);
        if (!audioRes.ok) continue;
        const arr = await audioRes.arrayBuffer();
        const buffer = await ctx.decodeAudioData(arr);
        loaded.push({
          rootMidi: z.rootMidi,
          minMidi: z.minMidi,
          maxMidi: z.maxMidi,
          url,
          buffer
        });
      }
      if (loaded.length > 0) {
        this.sampleZones.set(voiceId, loaded);
      }
    } catch {
      // Offline/unbundled fallback: per-voice Karplus-Strong physical model stays active
    }
  }

  public getCurrentTime(): number {
    return this.ensureContext()?.currentTime ?? 0;
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  private getPluckedBuffer(ctx: AudioContext, midi: number, durationSec = 1.9): AudioBuffer {
    const roundedMidi = Math.round(midi);
    const profile = GUITAR_VOICE_PROFILES[this.voice];
    const cacheKey = `${this.voice}:${roundedMidi}:${ctx.sampleRate}:${durationSec}`;
    const existing = this.bufferCache.get(cacheKey);
    if (existing) return existing;

    const sampleRate = ctx.sampleRate;
    const totalSamples = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const data = buffer.getChannelData(0);

    const freq = 440 * Math.pow(2, (roundedMidi - 69) / 12);
    const period = Math.max(2, Math.round(sampleRate / freq));
    const ring = new Float32Array(period);

    // Voice-tailored plucked excitation: filtered noise burst
    const b = profile.excitationBrightness;
    let prevNoise = 0;
    for (let i = 0; i < period; i++) {
      const white = Math.random() * 2 - 1;
      prevNoise = b * white + (1 - b) * prevNoise;
      ring[i] = prevNoise;
    }

    // Frequency- & voice-dependent decay factor so bass strings sustain naturally
    const decay =
      roundedMidi < 55
        ? Math.min(0.9972, profile.baseDecay + 0.0018)
        : roundedMidi < 67
          ? profile.baseDecay
          : Math.max(0.989, profile.baseDecay - 0.0022);
    const blend = this.voice === 'steel_acoustic' ? 0.52 : 0.5;

    let ptr = 0;
    for (let i = 0; i < totalSamples; i++) {
      const nextPtr = (ptr + 1) % period;
      const sample = decay * (blend * ring[ptr] + (1 - blend) * ring[nextPtr]);
      ring[ptr] = sample;
      data[i] = sample;
      ptr = nextPtr;
    }

    // Prevent large memory growth by capping cache size
    if (this.bufferCache.size > 144) {
      const firstKey = this.bufferCache.keys().next().value;
      if (firstKey) this.bufferCache.delete(firstKey);
    }
    this.bufferCache.set(cacheKey, buffer);
    return buffer;
  }

  public scheduleNote(
    midi: number,
    startTime: number,
    durationSec = 1.6,
    velocity = 0.75
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.bodyResonance) return;

    const zones = this.sampleZones.get(this.voice);
    const matchedZone = zones?.find((z) => midi >= z.minMidi && midi <= z.maxMidi && z.buffer);

    const source = ctx.createBufferSource();
    if (matchedZone?.buffer) {
      source.buffer = matchedZone.buffer;
      source.playbackRate.value = Math.pow(2, (midi - matchedZone.rootMidi) / 12);
    } else {
      source.buffer = this.getPluckedBuffer(ctx, midi, Math.max(1.2, durationSec + 0.25));
    }

    const env = ctx.createGain();
    const safeStart = Math.max(ctx.currentTime, startTime);
    const releaseStart = safeStart + Math.max(0.15, durationSec - 0.12);

    env.gain.setValueAtTime(0.0001, safeStart);
    env.gain.linearRampToValueAtTime(Math.max(0.05, velocity * 0.55), safeStart + 0.004);
    env.gain.setValueAtTime(Math.max(0.05, velocity * 0.55), releaseStart);
    env.gain.exponentialRampToValueAtTime(0.0001, releaseStart + 0.14);

    source.connect(env);
    env.connect(this.bodyResonance);
    source.onended = () => {
      try {
        source.disconnect();
        env.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };
    source.start(safeStart);
    source.stop(releaseStart + 0.16);
  }

  public scheduleClick(startTime: number, isDownbeat = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const safeStart = Math.max(ctx.currentTime, startTime);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isDownbeat ? 1150 : 820, safeStart);

    gain.gain.setValueAtTime(0.0001, safeStart);
    gain.gain.linearRampToValueAtTime(isDownbeat ? 0.18 : 0.1, safeStart + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeStart + 0.045);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };
    osc.start(safeStart);
    osc.stop(safeStart + 0.055);
  }

  public strumVoicing(
    voicing: ChordVoicing,
    tuning: string[],
    options?: {
      startTime?: number;
      strumDelayMs?: number;
      direction?: 'down' | 'up';
      durationSec?: number;
      velocity?: number;
    }
  ): void {
    const ctx = this.unlockSync();
    if (!ctx) return;

    const midis = getVoicingMidiNotes(voicing, tuning);
    if (midis.length === 0) return;

    const scheduleAll = (activeCtx: AudioContext) => {
      const ordered = options?.direction === 'up' ? [...midis].reverse() : midis;
      const baseTime = options?.startTime ?? activeCtx.currentTime + 0.01;
      const delaySec = (options?.strumDelayMs ?? 28) / 1000;
      const durationSec = options?.durationSec ?? 1.65;
      const velocity = options?.velocity ?? 0.78;

      ordered.forEach((midi, idx) => {
        const humanJitter = (Math.random() - 0.5) * 0.004;
        this.scheduleNote(midi, baseTime + idx * delaySec + Math.max(0, humanJitter), durationSec, velocity);
      });
    };

    if (ctx.state === 'running' || options?.startTime !== undefined) {
      scheduleAll(ctx);
    } else {
      void this.ensureRunning().then((liveCtx) => {
        if (liveCtx) scheduleAll(liveCtx);
      });
    }
  }

  public playNoteNames(
    noteNames: string[],
    mode: 'block' | 'scale' = 'scale',
    stepSec = 0.24
  ): void {
    const ctx = this.unlockSync();
    if (!ctx || noteNames.length === 0) return;

    let prevMidi = 48; // Start around C3
    const midis = noteNames.map((name, idx) => {
      const withOctave = /\d$/.test(name) ? name : `${name}3`;
      let m = Note.midi(withOctave) ?? 48;
      if (idx > 0) {
        while (m <= prevMidi) m += 12;
      } else {
        while (m < 45) m += 12;
      }
      prevMidi = m;
      return m;
    });

    const scheduleNotes = (activeCtx: AudioContext) => {
      const baseTime = activeCtx.currentTime + 0.015;
      midis.forEach((midi, idx) => {
        const offset = mode === 'block' ? idx * 0.024 : idx * stepSec;
        const dur = mode === 'block' ? 1.5 : Math.max(0.45, stepSec * 1.4);
        this.scheduleNote(midi, baseTime + offset, dur, 0.75);
      });
    };

    if (ctx.state === 'running') {
      scheduleNotes(ctx);
    } else {
      void this.ensureRunning().then((liveCtx) => {
        if (liveCtx) scheduleNotes(liveCtx);
      });
    }
  }
}

export const guitarSynth = new GuitarSynthEngine();

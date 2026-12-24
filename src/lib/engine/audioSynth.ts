import { Note } from 'tonal';
import type { ChordVoicing } from '../types/schema';
import { getVoicingMidiNotes } from './voicingEngine';

export type GuitarVoiceId =
  | 'classical_nylon'
  | 'steel_acoustic'
  | 'lucille_archtop'
  | 'studio_clean';

export type MetronomeSoundId = 'woodblock' | 'rimshot' | 'hihat' | 'beep';
export type MetronomeSubdivision = 'quarter' | 'eighth' | 'triplet';

export interface GuitarVoiceProfile {
  id: GuitarVoiceId;
  label: string;
  subtitle: string;
  bodyCutoffHz: number;
  pluckPeakHz: number;
  lowMidBoostDb: number;
  lowMidFreqHz: number;
  harmonics: [number, number, number, number];
  attackMs: number;
  decayFactor: number;
  pickMix: number;
  sampleBaseUrl: string;
}

export const GUITAR_VOICE_PROFILES: Record<GuitarVoiceId, GuitarVoiceProfile> = {
  classical_nylon: {
    id: 'classical_nylon',
    label: 'Classical Nylon',
    subtitle: 'Warm fingerstyle cedar concert tone',
    bodyCutoffHz: 2350,
    pluckPeakHz: 3900,
    lowMidBoostDb: 2.6,
    lowMidFreqHz: 210,
    harmonics: [1.0, 0.34, 0.14, 0.04],
    attackMs: 14,
    decayFactor: 1.0,
    pickMix: 0.055,
    sampleBaseUrl: '/samples/classical_nylon'
  },
  steel_acoustic: {
    id: 'steel_acoustic',
    label: 'Steel Acoustic',
    subtitle: 'Airy dreadnought shimmer & overtones',
    bodyCutoffHz: 4200,
    pluckPeakHz: 6200,
    lowMidBoostDb: 1.8,
    lowMidFreqHz: 180,
    harmonics: [1.0, 0.44, 0.24, 0.1],
    attackMs: 9,
    decayFactor: 1.15,
    pickMix: 0.09,
    sampleBaseUrl: '/samples/steel_acoustic'
  },
  lucille_archtop: {
    id: 'lucille_archtop',
    label: 'Lucille Archtop',
    subtitle: 'Velvet hollowbody jazz neck pickup',
    bodyCutoffHz: 1900,
    pluckPeakHz: 3100,
    lowMidBoostDb: 3.1,
    lowMidFreqHz: 255,
    harmonics: [1.0, 0.26, 0.08, 0.02],
    attackMs: 16,
    decayFactor: 1.2,
    pickMix: 0.035,
    sampleBaseUrl: '/samples/lucille_archtop'
  },
  studio_clean: {
    id: 'studio_clean',
    label: 'Studio Clean',
    subtitle: 'Smooth balanced studio fingerstyle clean',
    bodyCutoffHz: 3150,
    pluckPeakHz: 4900,
    lowMidBoostDb: 2.1,
    lowMidFreqHz: 235,
    harmonics: [1.0, 0.38, 0.16, 0.05],
    attackMs: 11,
    decayFactor: 1.12,
    pickMix: 0.06,
    sampleBaseUrl: '/samples/studio_clean'
  }
};

interface SampleZone {
  rootMidi: number;
  minMidi: number;
  maxMidi: number;
  url: string;
  buffer?: AudioBuffer;
}

interface ActiveVoiceHandle {
  stopAt: (fadeOutEndSec: number) => void;
}

/**
 * Offline Web Audio API Guitar Synthesizer (Warm Multi-Harmonic & Room-Resonant DSP).
 * Supports multi-sampled local packs (`/samples/<voice>/manifest.json`) when bundled,
 * falling back seamlessly to a smooth, click-free warm physical/harmonic guitar engine
 * with polyphonic voice tracking, room warmth convolver, and sample-accurate metronome clicks.
 */
class GuitarSynthEngine {
  private ctx: AudioContext | null = null;
  private instrumentBus: GainNode | null = null;
  private bodyResonance: BiquadFilterNode | null = null;
  private bodyFilter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private masterGain: GainNode | null = null;
  private metroMasterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private sampleZones = new Map<GuitarVoiceId, SampleZone[]>();
  private sampleLoadAttempted = new Set<GuitarVoiceId>();
  private activeVoices = new Set<ActiveVoiceHandle>();

  private voice: GuitarVoiceId = 'lucille_archtop';
  private volume = 0.8;
  private warmth = 0.38;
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

  private createRoomImpulse(ctx: AudioContext, durationSec = 1.45, decay = 2.6): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const ir = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Soft damped early/late room reflections for natural wooden warmth
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env;
      }
    }
    return ir;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.max(256, Math.floor(ctx.sampleRate * 0.14));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lp = lp * 0.55 + white * 0.45;
      data[i] = lp;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private buildAudioGraph(ctx: AudioContext): void {
    const profile = GUITAR_VOICE_PROFILES[this.voice];

    this.instrumentBus = ctx.createGain();
    this.instrumentBus.gain.value = 1.0;

    this.bodyResonance = ctx.createBiquadFilter();
    this.bodyResonance.type = 'peaking';
    this.bodyResonance.frequency.value = profile.lowMidFreqHz;
    this.bodyResonance.Q.value = 1.05;
    this.bodyResonance.gain.value = profile.lowMidBoostDb;

    this.bodyFilter = ctx.createBiquadFilter();
    this.bodyFilter.type = 'lowpass';
    this.bodyFilter.frequency.value = profile.bodyCutoffHz;
    this.bodyFilter.Q.value = 0.65;

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 1.0 - this.warmth * 0.18;

    this.wetGain = ctx.createGain();
    this.wetGain.gain.value = this.warmth * 0.44;

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.createRoomImpulse(ctx);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;

    this.metroMasterGain = ctx.createGain();
    this.metroMasterGain.gain.value = 1.0;

    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -4;
    this.limiter.knee.value = 6;
    this.limiter.ratio.value = 8;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.09;

    this.instrumentBus.connect(this.bodyResonance);
    this.bodyResonance.connect(this.bodyFilter);

    this.bodyFilter.connect(this.dryGain);
    this.dryGain.connect(this.masterGain);

    this.bodyFilter.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    this.wetGain.connect(this.masterGain);

    this.masterGain.connect(this.limiter);
    this.metroMasterGain.connect(this.limiter);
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
    this.stopAllNotes();
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignore close errors
      }
    }
    this.ctx = null;
    this.instrumentBus = null;
    this.bodyResonance = null;
    this.bodyFilter = null;
    this.dryGain = null;
    this.wetGain = null;
    this.convolver = null;
    this.masterGain = null;
    this.metroMasterGain = null;
    this.limiter = null;
    this.noiseBuffer = null;
    this.silentUnlocked = false;
    this.sampleZones.clear();
    this.sampleLoadAttempted.clear();
    return this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.setAudioSession('playback');

    if (this.ctx && (this.ctx.state as string) === 'closed') {
      this.ctx = null;
      this.noiseBuffer = null;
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
    const resolved: GuitarVoiceId = GUITAR_VOICE_PROFILES[nextVoice] ? nextVoice : 'lucille_archtop';
    this.voice = resolved;
    const profile = GUITAR_VOICE_PROFILES[resolved];
    if (this.ctx && this.bodyFilter && this.bodyResonance) {
      const now = this.ctx.currentTime;
      this.bodyFilter.frequency.setTargetAtTime(profile.bodyCutoffHz, now, 0.03);
      this.bodyResonance.frequency.setTargetAtTime(profile.lowMidFreqHz, now, 0.03);
      this.bodyResonance.gain.setTargetAtTime(profile.lowMidBoostDb, now, 0.03);
    }
    void this.preloadVoiceSamples(resolved);
  }

  public async preloadVoiceSamples(voiceId: GuitarVoiceId): Promise<void> {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    if (this.sampleLoadAttempted.has(voiceId)) return;
    this.sampleLoadAttempted.add(voiceId);

    const profile = GUITAR_VOICE_PROFILES[voiceId];
    if (!profile) return;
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
      // Offline/unbundled fallback: warm multi-harmonic DSP voice remains active
    }
  }

  public getCurrentTime(): number {
    return this.ensureContext()?.currentTime ?? 0;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public getWarmth(): number {
    return this.warmth;
  }

  public setWarmth(value: number): void {
    this.warmth = Math.max(0, Math.min(1, value));
    if (this.ctx && this.wetGain && this.dryGain) {
      const now = this.ctx.currentTime;
      this.dryGain.gain.setTargetAtTime(1.0 - this.warmth * 0.18, now, 0.03);
      this.wetGain.gain.setTargetAtTime(this.warmth * 0.44, now, 0.03);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
  }

  /**
   * Immediately fades out and halts all ringing or future-scheduled guitar notes.
   * Ensures zero audio overlap when switching songs or previewing a new measure.
   */
  public stopAllNotes(): void {
    if (!this.ctx || this.activeVoices.size === 0) {
      this.activeVoices.clear();
      return;
    }
    const now = this.ctx.currentTime;
    const handles = Array.from(this.activeVoices);
    this.activeVoices.clear();
    for (const handle of handles) {
      try {
        handle.stopAt(now + 0.022);
      } catch {
        // Ignore stopped voice errors
      }
    }
  }

  private registerVoiceHandle(handle: ActiveVoiceHandle): void {
    // Cap polyphony gracefully to keep mobile CPU clean on dense passages
    if (this.activeVoices.size >= 36) {
      const oldest = this.activeVoices.values().next().value;
      if (oldest && this.ctx) {
        this.activeVoices.delete(oldest);
        oldest.stopAt(this.ctx.currentTime + 0.02);
      }
    }
    this.activeVoices.add(handle);
  }

  public scheduleNote(
    midi: number,
    startTime: number,
    durationSec = 1.6,
    velocity = 0.75,
    isMelody = false
  ): void {
    const ctx = this.unlockSync();
    if (!ctx || !this.instrumentBus) return;

    const zones = this.sampleZones.get(this.voice);
    const matchedZone = zones?.find((z) => midi >= z.minMidi && midi <= z.maxMidi && z.buffer);
    const safeStart = Math.max(ctx.currentTime + 0.004, startTime);

    if (matchedZone?.buffer) {
      const source = ctx.createBufferSource();
      source.buffer = matchedZone.buffer;
      source.playbackRate.value = Math.pow(2, (midi - matchedZone.rootMidi) / 12);

      const env = ctx.createGain();
      const peak = Math.max(0.05, velocity * (isMelody ? 0.62 : 0.46));
      const releaseStart = safeStart + Math.max(0.18, durationSec - 0.1);

      env.gain.setValueAtTime(0.0001, safeStart);
      env.gain.linearRampToValueAtTime(peak, safeStart + 0.008);
      env.gain.exponentialRampToValueAtTime(Math.max(0.001, peak * 0.42), releaseStart);
      env.gain.exponentialRampToValueAtTime(0.0001, releaseStart + 0.16);

      source.connect(env);
      env.connect(this.instrumentBus);

      let stopped = false;
      const handle: ActiveVoiceHandle = {
        stopAt: (fadeEnd: number) => {
          if (stopped) return;
          stopped = true;
          try {
            const now = ctx.currentTime;
            env.gain.cancelScheduledValues(now);
            env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), now);
            env.gain.exponentialRampToValueAtTime(0.0001, fadeEnd);
            source.stop(fadeEnd + 0.015);
          } catch {
            // Ignore cleanup errors
          }
        }
      };
      this.registerVoiceHandle(handle);

      source.onended = () => {
        this.activeVoices.delete(handle);
        try {
          source.disconnect();
          env.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      };

      source.start(safeStart);
      source.stop(releaseStart + 0.18);
      return;
    }

    // Smooth Warm Multi-Harmonic + Pluck-Transient Synthesis
    const profile = GUITAR_VOICE_PROFILES[this.voice];
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const pitchRegister = Math.max(0.55, Math.min(1.4, 220 / freq));
    const totalDur = Math.max(0.42, durationSec * profile.decayFactor * Math.min(1.35, pitchRegister));
    const stopTime = safeStart + totalDur + 0.22;

    const noteFilter = ctx.createBiquadFilter();
    noteFilter.type = 'lowpass';
    const peakCut = Math.min(
      9500,
      (isMelody ? profile.pluckPeakHz * 1.15 : profile.pluckPeakHz) * (0.72 + velocity * 0.35)
    );
    const steadyCut = Math.max(700, profile.bodyCutoffHz * (isMelody ? 1.12 : 0.92));
    noteFilter.frequency.setValueAtTime(peakCut, safeStart);
    noteFilter.frequency.exponentialRampToValueAtTime(steadyCut, safeStart + 0.26);
    noteFilter.Q.value = 0.7;

    const noteEnv = ctx.createGain();
    const peakGain = Math.min(0.46, Math.max(0.04, velocity * (isMelody ? 0.34 : 0.24)));
    const attackSec = profile.attackMs / 1000;

    noteEnv.gain.setValueAtTime(0.0001, safeStart);
    noteEnv.gain.linearRampToValueAtTime(peakGain, safeStart + attackSec);
    noteEnv.gain.exponentialRampToValueAtTime(Math.max(0.0008, peakGain * 0.38), safeStart + totalDur * 0.45);
    noteEnv.gain.exponentialRampToValueAtTime(0.0001, safeStart + totalDur);

    noteFilter.connect(noteEnv);
    noteEnv.connect(this.instrumentBus);

    const oscs: OscillatorNode[] = [];
    const partialGains: GainNode[] = [];
    const ratios = [1, 2, 3, 4];

    for (let i = 0; i < ratios.length; i++) {
      const weight = profile.harmonics[i];
      if (weight <= 0.005) continue;
      const harmonicFreq = freq * ratios[i];
      if (harmonicFreq >= ctx.sampleRate * 0.42) continue;

      const osc = ctx.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sine';
      // Microscopic string chorus warmth on upper partials
      const detuneCents = i === 0 ? 0 : (i % 2 === 0 ? -1.4 : 1.4);
      osc.frequency.setValueAtTime(harmonicFreq, safeStart);
      osc.detune.setValueAtTime(detuneCents, safeStart);

      const pGain = ctx.createGain();
      const partialDecay = i === 0 ? totalDur : totalDur / (1 + i * 0.55);
      pGain.gain.setValueAtTime(weight, safeStart);
      pGain.gain.exponentialRampToValueAtTime(0.0001, safeStart + Math.max(0.14, partialDecay));

      osc.connect(pGain);
      pGain.connect(noteFilter);
      osc.start(safeStart);
      osc.stop(stopTime);

      oscs.push(osc);
      partialGains.push(pGain);
    }

    // Soft finger/plectrum transient burst for realistic acoustic attack
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);
    const noiseBp = ctx.createBiquadFilter();
    noiseBp.type = 'bandpass';
    noiseBp.frequency.setValueAtTime(Math.min(3600, freq * 3.2), safeStart);
    noiseBp.Q.value = 1.4;
    const noiseGain = ctx.createGain();
    const transientPeak = Math.min(0.12, peakGain * profile.pickMix * 2.2);
    noiseGain.gain.setValueAtTime(0.0001, safeStart);
    noiseGain.gain.linearRampToValueAtTime(transientPeak, safeStart + 0.003);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, safeStart + 0.032);

    noiseSrc.connect(noiseBp);
    noiseBp.connect(noiseGain);
    noiseGain.connect(noteFilter);
    noiseSrc.start(safeStart);
    noiseSrc.stop(safeStart + 0.05);

    let stopped = false;
    const handle: ActiveVoiceHandle = {
      stopAt: (fadeEnd: number) => {
        if (stopped) return;
        stopped = true;
        try {
          const now = ctx.currentTime;
          noteEnv.gain.cancelScheduledValues(now);
          noteEnv.gain.setValueAtTime(Math.max(0.0001, noteEnv.gain.value), now);
          noteEnv.gain.exponentialRampToValueAtTime(0.0001, fadeEnd);
          for (const osc of oscs) {
            osc.stop(fadeEnd + 0.015);
          }
          noiseSrc.stop(fadeEnd + 0.01);
        } catch {
          // Ignore already stopped oscillators
        }
      }
    };
    this.registerVoiceHandle(handle);

    if (oscs[0]) {
      oscs[0].onended = () => {
        this.activeVoices.delete(handle);
        try {
          for (const osc of oscs) osc.disconnect();
          for (const pg of partialGains) pg.disconnect();
          noiseSrc.disconnect();
          noiseBp.disconnect();
          noiseGain.disconnect();
          noteFilter.disconnect();
          noteEnv.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      };
    } else {
      this.activeVoices.delete(handle);
    }
  }

  public scheduleClick(
    startTime: number,
    isDownbeat = false,
    options?: {
      sound?: MetronomeSoundId;
      isSubdivision?: boolean;
      volume?: number;
    }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.metroMasterGain) return;

    const sound: MetronomeSoundId = options?.sound ?? 'woodblock';
    const isSub = options?.isSubdivision ?? false;
    const baseVol = Math.max(0, Math.min(1, options?.volume ?? 0.7)) * (isSub ? 0.34 : isDownbeat ? 0.62 : 0.42);
    if (baseVol <= 0.001) return;

    const safeStart = Math.max(ctx.currentTime + 0.002, startTime);

    if (sound === 'hihat') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(isDownbeat ? 5800 : 7200, safeStart);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, safeStart);
      gain.gain.linearRampToValueAtTime(baseVol * 0.65, safeStart + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, safeStart + (isDownbeat ? 0.065 : 0.036));
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(this.metroMasterGain);
      noise.onended = () => {
        try {
          noise.disconnect();
          hp.disconnect();
          gain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      };
      noise.start(safeStart);
      noise.stop(safeStart + 0.08);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (sound === 'woodblock') {
      osc.type = 'sine';
      const freq = isDownbeat ? 1160 : isSub ? 760 : 880;
      osc.frequency.setValueAtTime(freq, safeStart);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.74, safeStart + 0.038);
    } else if (sound === 'rimshot') {
      osc.type = 'triangle';
      const freq = isDownbeat ? 520 : 410;
      osc.frequency.setValueAtTime(freq, safeStart);
      osc.frequency.exponentialRampToValueAtTime(165, safeStart + 0.03);
    } else {
      // 'beep'
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isDownbeat ? 1040 : isSub ? 680 : 780, safeStart);
    }

    gain.gain.setValueAtTime(0.0001, safeStart);
    gain.gain.linearRampToValueAtTime(baseVol * 0.55, safeStart + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, safeStart + (sound === 'rimshot' ? 0.042 : 0.055));

    osc.connect(gain);
    gain.connect(this.metroMasterGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };
    osc.start(safeStart);
    osc.stop(safeStart + 0.065);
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
      stopPrevious?: boolean;
    }
  ): void {
    const ctx = this.unlockSync();
    if (!ctx) return;

    const midis = getVoicingMidiNotes(voicing, tuning);
    if (midis.length === 0) return;

    if (options?.stopPrevious) {
      this.stopAllNotes();
    }

    const scheduleAll = (activeCtx: AudioContext) => {
      const ordered = options?.direction === 'up' ? [...midis].reverse() : midis;
      const baseTime = options?.startTime ?? activeCtx.currentTime + 0.015;
      const delaySec = (options?.strumDelayMs ?? 28) / 1000;
      const durationSec = options?.durationSec ?? 1.8;
      const velocity = options?.velocity ?? 0.78;

      ordered.forEach((midi, idx) => {
        const humanJitter = (Math.random() - 0.5) * 0.004;
        const isTop = ordered === midis ? idx === ordered.length - 1 : idx === 0;
        this.scheduleNote(
          midi,
          baseTime + idx * delaySec + Math.max(0, humanJitter),
          durationSec,
          velocity,
          isTop
        );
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
    this.stopAllNotes();

    let prevMidi = 48;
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
        const dur = mode === 'block' ? 1.65 : Math.max(0.5, stepSec * 1.45);
        this.scheduleNote(midi, baseTime + offset, dur, 0.78, idx === midis.length - 1);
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

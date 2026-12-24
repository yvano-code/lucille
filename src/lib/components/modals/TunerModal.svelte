<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Note } from 'tonal';
  import { guitarSynth } from '../../engine/audioSynth';
  import { isTauriRuntime, tauriInvoke } from '../../engine/storageAdapter';
  import {
    centsBetween,
    detectChordFromTimeDomain,
    detectPitchYIN,
    freqToMidi,
    INSTRUMENT_PROFILES,
    midiToFreq,
    noteLabelToTarget,
    type InstrumentProfileId
  } from '../../engine/tunerEngine';
  import { chartStore } from '../../stores/chartStore.svelte';

  interface TunerFramePayload {
    frequencyHz: number | null;
    clarity: number;
    rmsDb: number;
    peakDb: number;
  }

  interface Props {
    open: boolean;
    inlineMode?: boolean;
    onClose: () => void;
  }

  let { open, inlineMode = false, onClose }: Props = $props();

  let dialogEl: HTMLDialogElement | undefined = $state();
  let dragHandleEl: HTMLButtonElement | undefined = $state();
  let syncMode = $state<'chart' | 'manual'>('chart');
  let profileId = $state<InstrumentProfileId>('guitar_6');
  let tunerMode = $state<'auto_string' | 'target_string' | 'chromatic' | 'chord_detect'>('auto_string');
  let chordDetectEnabled = $state(true);
  let targetStringIndex = $state(0);
  let tunedStrings = $state<string[]>([]);
  let a4Hz = $state(440);
  let inputGainDb = $state(0);
  let rmsGateDb = $state(-48);
  let showCalibration = $state(false);
  let isDragging = $state(false);
  let moveAnnouncement = $state('');

  let isListening = $state(false);
  let micError = $state<string | null>(null);
  let detectedFreq = $state<number | null>(null);
  let detectedNote = $state('—');
  let centsOffset = $state(0);
  let detectedChord = $state<string | null>(null);
  let detectedChordNotes = $state<string[]>([]);
  let detectedChordAlts = $state<string[]>([]);
  let inputLevelDb = $state(-90);
  let isClipping = $state(false);
  let isCalibratingNoise = $state(false);
  let activeRefString = $state<string | null>(null);

  let audioCtx: AudioContext | null = null;
  let mediaStream: MediaStream | null = null;
  let gainNode: GainNode | null = null;
  let analyser: AnalyserNode | null = null;
  let rafId: number | null = null;
  let refOsc: OscillatorNode | null = null;
  let emaFreq: number | null = null;
  let unlistenFrame: (() => void) | null = null;
  let unlistenError: (() => void) | null = null;
  let noiseCalibrationSamples: number[] = [];
  let recentFreqs: number[] = [];
  let recentChordSymbols: string[] = [];
  let chordFrameCounter = 0;
  let silentFramesCount = 0;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  const activeProfile = $derived(
    INSTRUMENT_PROFILES.find((p) => p.id === profileId) ?? INSTRUMENT_PROFILES[0]
  );

  const activeStrings = $derived(
    syncMode === 'chart' ? chartStore.project.settings.tuning : activeProfile.defaultStrings
  );

  const stringTargets = $derived(
    activeStrings.map((s) => noteLabelToTarget(s, a4Hz))
  );

  const activeTarget = $derived(
    stringTargets[Math.min(targetStringIndex, Math.max(0, stringTargets.length - 1))] ?? null
  );

  const matchedStringLabel = $derived.by(() => {
    if (tunerMode === 'target_string') return activeTarget?.label ?? null;
    if (!detectedFreq || tunerMode === 'chromatic' || tunerMode === 'chord_detect') return null;
    let best = stringTargets[0];
    let bestAbsCents = Infinity;
    for (const target of stringTargets) {
      const diff = Math.abs(centsBetween(detectedFreq, target.freqHz));
      if (diff < bestAbsCents) {
        bestAbsCents = diff;
        best = target;
      }
    }
    return best?.label ?? null;
  });

  const tuningStatusText = $derived.by(() => {
    if (!detectedFreq) {
      if (isListening) {
        return tunerMode === 'target_string' && activeTarget
          ? `Play ${activeTarget.label}…`
          : 'Play a string…';
      }
      return 'Microphone idle';
    }
    if (Math.abs(centsOffset) <= 3) return 'In Tune ✓';
    return centsOffset < 0 ? 'Tune Up (Flat ↑)' : 'Tune Down (Sharp ↓)';
  });

  const tuningBandClass = $derived.by(() => {
    if (!detectedFreq) return 'band-idle';
    const abs = Math.abs(centsOffset);
    if (abs <= 3) return 'band-intune';
    if (abs <= 10) return 'band-close';
    return 'band-off';
  });

  function isDialogOpen(dlg: HTMLDialogElement): boolean {
    try {
      return dlg.matches(':popover-open') || dlg.open;
    } catch {
      return dlg.open;
    }
  }

  function clampPanelPosition(left: number, top: number) {
    if (!dialogEl || !isDialogOpen(dialogEl)) return;
    const maxLeft = Math.max(8, window.innerWidth - dialogEl.offsetWidth - 8);
    const maxTop = Math.max(8, window.innerHeight - dialogEl.offsetHeight - 8);
    dialogEl.style.left = `${Math.max(8, Math.min(left, maxLeft))}px`;
    dialogEl.style.top = `${Math.max(8, Math.min(top, maxTop))}px`;
    dialogEl.style.bottom = 'auto';
  }

  $effect(() => {
    if (inlineMode) {
      if (!open) {
        stopMic();
        stopReferenceTone();
      }
      return;
    }
    if (!dialogEl) return;
    const currentlyOpen = isDialogOpen(dialogEl);
    if (open && !currentlyOpen) {
      if (typeof dialogEl.showPopover === 'function') {
        dialogEl.showPopover();
      } else {
        dialogEl.show();
      }
      const rect = dialogEl.getBoundingClientRect();
      clampPanelPosition(rect.left, rect.top);
    } else if (!open && currentlyOpen) {
      stopMic();
      stopReferenceTone();
      if (typeof dialogEl.hidePopover === 'function' && dialogEl.matches(':popover-open')) {
        dialogEl.hidePopover();
      } else if (dialogEl.open) {
        dialogEl.close();
      }
    }
  });

  onDestroy(() => {
    stopMic();
    stopReferenceTone();
  });

  $effect(() => {
    if (!dialogEl || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => {
      if (!dialogEl || !isDialogOpen(dialogEl)) return;
      const rect = dialogEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        clampPanelPosition(rect.left, rect.top);
      }
    });
    obs.observe(dialogEl);
    return () => obs.disconnect();
  });

  $effect(() => {
    if (gainNode && audioCtx) {
      gainNode.gain.setTargetAtTime(Math.pow(10, inputGainDb / 20), audioCtx.currentTime, 0.02);
    }
    if (isListening && isTauriRuntime()) {
      void tauriInvoke('update_tuner_dsp', {
        rmsGateDb: isCalibratingNoise ? -120 : rmsGateDb,
        inputGainDb
      }).catch(() => {});
    }
  });

  function stopReferenceTone() {
    if (refOsc) {
      try {
        refOsc.stop();
        refOsc.disconnect();
      } catch {
        // Ignore already stopped
      }
      refOsc = null;
    }
    activeRefString = null;
  }

  function playReferenceString(label: string, freqHz: number) {
    if (activeRefString === label) {
      stopReferenceTone();
      return;
    }
    stopReferenceTone();
    guitarSynth.setAudioSession('playback');
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx || (audioCtx.state as string) === 'closed') audioCtx = new AudioCtx();
    if (audioCtx.state !== 'running') void audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freqHz;
    g.gain.setValueAtTime(0.001, audioCtx.currentTime);
    g.gain.linearRampToValueAtTime(0.16, audioCtx.currentTime + 0.03);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    refOsc = osc;
    activeRefString = label;
  }

  function processPitchFrame(frame: TunerFramePayload) {
    inputLevelDb = frame.rmsDb;
    isClipping = frame.peakDb >= -0.5;
    if (isCalibratingNoise) {
      noiseCalibrationSamples.push(frame.rmsDb);
    }

    if (frame.frequencyHz && frame.clarity > 0.78) {
      silentFramesCount = 0;
      recentFreqs = [...recentFreqs.slice(-2), frame.frequencyHz];
      const sorted = [...recentFreqs].sort((a, b) => a - b);
      const medianFreq = sorted[Math.floor(sorted.length / 2)];

      emaFreq = emaFreq ? emaFreq * 0.6 + medianFreq * 0.4 : medianFreq;
      detectedFreq = emaFreq;

      if (tunerMode === 'target_string' && activeTarget) {
        detectedNote = activeTarget.label;
        centsOffset = Math.max(-50, Math.min(50, centsBetween(emaFreq, activeTarget.freqHz)));
        if (Math.abs(centsOffset) <= 3 && !tunedStrings.includes(activeTarget.label)) {
          tunedStrings = [...tunedStrings, activeTarget.label];
        }
      } else if (tunerMode === 'auto_string' && stringTargets.length > 0) {
        let closest = stringTargets[0];
        let minAbs = Infinity;
        for (const t of stringTargets) {
          const abs = Math.abs(centsBetween(emaFreq, t.freqHz));
          if (abs < minAbs) {
            minAbs = abs;
            closest = t;
          }
        }
        detectedNote = closest.label;
        centsOffset = Math.max(-50, Math.min(50, centsBetween(emaFreq, closest.freqHz)));
        if (Math.abs(centsOffset) <= 3 && !tunedStrings.includes(closest.label)) {
          tunedStrings = [...tunedStrings, closest.label];
        }
      } else {
        const midi = Math.round(freqToMidi(emaFreq, a4Hz));
        detectedNote = Note.fromMidi(midi);
        const targetHz = midiToFreq(midi, a4Hz);
        centsOffset = Math.max(-50, Math.min(50, centsBetween(emaFreq, targetHz)));
      }
    } else if (frame.rmsDb < rmsGateDb) {
      silentFramesCount++;
      if (silentFramesCount > 6) {
        emaFreq = null;
        recentFreqs = [];
        recentChordSymbols = [];
        detectedFreq = null;
        detectedNote = '—';
        centsOffset = 0;
        detectedChord = null;
        detectedChordNotes = [];
        detectedChordAlts = [];
      }
    }
  }

  function processChordFrame(buffer: Float32Array, sampleRate: number) {
    if (tunerMode !== 'chord_detect' && !chordDetectEnabled) {
      detectedChord = null;
      detectedChordNotes = [];
      detectedChordAlts = [];
      return;
    }
    const res = detectChordFromTimeDomain(buffer, sampleRate, {
      a4Hz,
      rmsGateDb: isCalibratingNoise ? -120 : rmsGateDb
    });
    if (res.chordSymbol && res.confidence >= 0.42) {
      recentChordSymbols = [...recentChordSymbols.slice(-3), res.chordSymbol];
      const counts = new Map<string, number>();
      for (const s of recentChordSymbols) counts.set(s, (counts.get(s) ?? 0) + 1);
      const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? res.chordSymbol;
      detectedChord = best;
      detectedChordNotes = res.detectedNotes;
      detectedChordAlts = res.alternatives;
    } else if (res.detectedNotes.length < 2) {
      detectedChord = null;
      detectedChordNotes = res.detectedNotes;
      detectedChordAlts = [];
    }
  }

  async function startMic() {
    micError = null;
    emaFreq = null;
    recentFreqs = [];
    silentFramesCount = 0;

    if (isTauriRuntime()) {
      try {
        const { listen } = await import('@tauri-apps/api/event');
        unlistenFrame = await listen<TunerFramePayload>('tuner-frame', (event) => {
          processPitchFrame(event.payload);
        });
        unlistenError = await listen<string>('tuner-error', (event) => {
          micError = event.payload;
        });

        await tauriInvoke('start_tuner', {
          minFreqHz: activeProfile.minFreqHz,
          maxFreqHz: activeProfile.maxFreqHz,
          highPassHz: activeProfile.highPassHz,
          lowPassHz: activeProfile.lowPassHz,
          rmsGateDb,
          inputGainDb
        });
        isListening = true;
      } catch (err) {
        micError =
          err instanceof Error
            ? err.message
            : typeof err === 'string'
              ? err
              : 'Could not start native microphone stream.';
        stopMic();
      }
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      micError =
        'Microphone API (navigator.mediaDevices.getUserMedia) is unavailable in this context. Use HTTPS, localhost in a modern browser, or the Lucille desktop app.';
      return;
    }

    try {
      guitarSynth.setAudioSession('play-and-record');
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        micError = 'Web Audio API is unavailable in this browser.';
        return;
      }
      if (!audioCtx || (audioCtx.state as string) === 'closed') audioCtx = new AudioCtx();
      if (audioCtx.state !== 'running') await audioCtx.resume();

      const source = audioCtx.createMediaStreamSource(mediaStream);
      gainNode = audioCtx.createGain();
      gainNode.gain.value = Math.pow(10, inputGainDb / 20);

      const limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -0.5;
      limiter.ratio.value = 16;
      limiter.attack.value = 0.001;

      const hp = audioCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = activeProfile.highPassHz;

      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = activeProfile.lowPassHz;

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = activeProfile.fftSize;

      source.connect(gainNode);
      gainNode.connect(limiter);
      limiter.connect(hp);
      hp.connect(lp);
      lp.connect(analyser);

      isListening = true;

      const buffer = new Float32Array(analyser.fftSize);
      const tick = () => {
        if (!isListening || !analyser || !audioCtx) return;
        analyser.getFloatTimeDomainData(buffer);
        const res = detectPitchYIN(buffer, audioCtx.sampleRate, {
          minFreqHz: activeProfile.minFreqHz,
          maxFreqHz: activeProfile.maxFreqHz,
          rmsGateDb: isCalibratingNoise ? -120 : rmsGateDb
        });
        processPitchFrame(res);
        chordFrameCounter = (chordFrameCounter + 1) % 3;
        if (chordFrameCounter === 0) {
          processChordFrame(buffer, audioCtx.sampleRate);
        }
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    } catch (err) {
      micError =
        err instanceof Error
          ? err.message
          : 'Microphone permission denied or no audio input available.';
      stopMic();
    }
  }

  function stopMic() {
    isListening = false;
    if (unlistenFrame) {
      unlistenFrame();
      unlistenFrame = null;
    }
    if (unlistenError) {
      unlistenError();
      unlistenError = null;
    }
    if (isTauriRuntime()) {
      void tauriInvoke('stop_tuner').catch(() => {});
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (mediaStream) {
      for (const track of mediaStream.getTracks()) {
        track.stop();
      }
      mediaStream = null;
    }
    guitarSynth.setAudioSession('playback');
    detectedFreq = null;
    detectedNote = '—';
    centsOffset = 0;
    detectedChord = null;
    detectedChordNotes = [];
    detectedChordAlts = [];
    recentChordSymbols = [];
  }

  function calibrateNoiseFloor() {
    if (!isListening) return;
    isCalibratingNoise = true;
    noiseCalibrationSamples = [];

    if (isTauriRuntime()) {
      void tauriInvoke('update_tuner_dsp', { rmsGateDb: -120, inputGainDb }).catch(() => {});
      window.setTimeout(() => {
        if (noiseCalibrationSamples.length > 0) {
          const sorted = [...noiseCalibrationSamples].sort((a, b) => a - b);
          const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
          rmsGateDb = Math.max(-75, Math.min(-20, Math.round(p95 + 8)));
        }
        isCalibratingNoise = false;
        void tauriInvoke('update_tuner_dsp', { rmsGateDb, inputGainDb }).catch(() => {});
      }, 1500);
      return;
    }

    if (!analyser) {
      isCalibratingNoise = false;
      return;
    }
    const samples: number[] = [];
    const buf = new Float32Array(analyser.fftSize);
    const id = window.setInterval(() => {
      if (!analyser) return;
      analyser.getFloatTimeDomainData(buf);
      const res = detectPitchYIN(buf, audioCtx?.sampleRate ?? 48000, { rmsGateDb: -120 });
      samples.push(res.rmsDb);
    }, 100);

    window.setTimeout(() => {
      window.clearInterval(id);
      if (samples.length > 0) {
        samples.sort((a, b) => a - b);
        const p95 = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.95))];
        rmsGateDb = Math.max(-75, Math.min(-20, Math.round(p95 + 8)));
      }
      isCalibratingNoise = false;
    }, 1500);
  }

  function handleClose() {
    stopMic();
    stopReferenceTone();
    onClose();
  }

  function handleHeaderPointerDown(e: PointerEvent) {
    if (!dialogEl || !dragHandleEl) return;
    if (e.button !== 0) return;
    const rect = dialogEl.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    isDragging = true;
    dragHandleEl.setPointerCapture(e.pointerId);
  }

  function handleHeaderPointerMove(e: PointerEvent) {
    if (!isDragging || !dragHandleEl?.hasPointerCapture(e.pointerId)) return;
    clampPanelPosition(e.clientX - dragOffsetX, e.clientY - dragOffsetY);
  }

  function handleHeaderLostCapture() {
    isDragging = false;
  }

  function handleDragHandleKeydown(e: KeyboardEvent) {
    if (!dialogEl) return;
    const step = 16;
    const rect = dialogEl.getBoundingClientRect();
    let nx = rect.left;
    let ny = rect.top;
    let dir = '';
    if (e.key === 'ArrowLeft') { nx -= step; dir = 'left'; }
    else if (e.key === 'ArrowRight') { nx += step; dir = 'right'; }
    else if (e.key === 'ArrowUp') { ny -= step; dir = 'up'; }
    else if (e.key === 'ArrowDown') { ny += step; dir = 'down'; }
    if (!dir) return;
    e.preventDefault();
    clampPanelPosition(nx, ny);
    moveAnnouncement = `Tuner moved ${dir}`;
  }
</script>

<svelte:window
  onresize={() => {
    if (dialogEl && isDialogOpen(dialogEl)) {
      const rect = dialogEl.getBoundingClientRect();
      clampPanelPosition(rect.left, rect.top);
    }
  }}
  onkeydown={(e) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      handleClose();
    }
  }}
/>

{#snippet tunerPanel()}
  <div class="tuner-panel">
    <header class="tuner-header">
      <div class="tuner-title-wrap">
        {#if !inlineMode}
          <button
            bind:this={dragHandleEl}
            type="button"
            class={['drag-handle', isDragging && 'is-dragging']}
            aria-label="Move tuner panel. Drag or use arrow keys."
            title="Drag or use arrow keys to move"
            onpointerdown={handleHeaderPointerDown}
            onpointermove={handleHeaderPointerMove}
            onlostpointercapture={handleHeaderLostCapture}
            onkeydown={handleDragHandleKeydown}
          >
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="9" cy="6" r="1.2" /><circle cx="15" cy="6" r="1.2" />
              <circle cx="9" cy="12" r="1.2" /><circle cx="15" cy="12" r="1.2" />
              <circle cx="9" cy="18" r="1.2" /><circle cx="15" cy="18" r="1.2" />
            </svg>
          </button>
        {/if}
        <div>
          <h2 id="tuner-dialog-title" class="tuner-title">Guitar &amp; Chromatic Tuner</h2>
          <p class="tuner-subtitle">
            {inlineMode ? `A4 = ${a4Hz} Hz · ${activeStrings.join(' ')}` : `Moveable · Resizable · A4 = ${a4Hz} Hz`}
          </p>
        </div>
      </div>
      {#if !inlineMode}
        <button type="button" class="close-btn" aria-label="Close tuner" onclick={handleClose}>
          ×
        </button>
      {/if}
    </header>
    <div class="visually-hidden" aria-live="polite">{moveAnnouncement}</div>

    <div class="tuner-controls-bar">
      <div class="mode-pills" role="group" aria-label="Tuning source">
        <button
          type="button"
          class={['pill-btn', syncMode === 'chart' && 'is-active']}
          onclick={() => {
            syncMode = 'chart';
            tunedStrings = [];
          }}
        >
          Chart Tuning
        </button>
        <button
          type="button"
          class={['pill-btn', syncMode === 'manual' && 'is-active']}
          onclick={() => {
            syncMode = 'manual';
            tunedStrings = [];
          }}
        >
          Preset
        </button>
      </div>

      {#if syncMode === 'manual'}
        <label for="tuner-profile-select" class="visually-hidden">Instrument profile</label>
        <select
          id="tuner-profile-select"
          class="tuner-select"
          bind:value={profileId}
        >
          {#each INSTRUMENT_PROFILES as prof (prof.id)}
            <option value={prof.id}>{prof.label}</option>
          {/each}
        </select>
      {/if}

      <div class="mode-pills" role="group" aria-label="Detection mode">
        <button
          type="button"
          class={['pill-btn', tunerMode === 'auto_string' && 'is-active']}
          onclick={() => (tunerMode = 'auto_string')}
        >
          Auto
        </button>
        <button
          type="button"
          class={['pill-btn', tunerMode === 'target_string' && 'is-active']}
          onclick={() => (tunerMode = 'target_string')}
        >
          Target
        </button>
        <button
          type="button"
          class={['pill-btn', tunerMode === 'chromatic' && 'is-active']}
          onclick={() => (tunerMode = 'chromatic')}
        >
          Chromatic
        </button>
        <button
          type="button"
          class={['pill-btn', tunerMode === 'chord_detect' && 'is-active']}
          onclick={() => (tunerMode = 'chord_detect')}
        >
          Chord
        </button>
      </div>

      {#if tunerMode !== 'chord_detect'}
        <button
          type="button"
          class={['chord-id-opt-btn', chordDetectEnabled && 'is-on']}
          aria-pressed={chordDetectEnabled}
          title="Also identify chords in real time when strumming multiple strings"
          onclick={() => (chordDetectEnabled = !chordDetectEnabled)}
        >
          Live Chord ID: {chordDetectEnabled ? 'On' : 'Off'}
        </button>
      {/if}
    </div>

    <div class={['meter-card', tuningBandClass]}>
      {#if tunerMode === 'chord_detect'}
        <div class="note-readout">
          <span class="target-caption">Real-Time Chord Recognition</span>
          <span class="big-note chord-big">{detectedChord ?? 'Strum chord…'}</span>
          {#if detectedChordNotes.length > 0}
            <span class="freq-readout">Notes: {detectedChordNotes.join(' · ')}</span>
          {:else}
            <span class="freq-readout">{isListening ? 'Listening for 2+ notes…' : 'Microphone idle'}</span>
          {/if}
          {#if detectedChordAlts.length > 0}
            <span class="chord-alts">Also matches: {detectedChordAlts.join(', ')}</span>
          {/if}
          <div class="chord-detect-actions">
            {#if detectedChord}
              <button
                type="button"
                class="pill-btn is-active"
                onclick={() => chartStore.addChordToActiveSection(detectedChord!)}
              >
                + Add {detectedChord} to Chart
              </button>
            {/if}
            <button
              type="button"
              class="pill-btn"
              onclick={() => (tunerMode = 'auto_string')}
            >
              Tune Strings →
            </button>
          </div>
        </div>
      {:else}
        <div class="note-readout">
          <span class="target-caption">
            {#if tunerMode === 'target_string' && activeTarget}
              Target: {activeTarget.label} ({activeTarget.freqHz.toFixed(2)} Hz)
            {:else if tunerMode === 'auto_string'}
              Auto: Nearest string in tuning
            {:else}
              Chromatic (All pitches)
            {/if}
          </span>
          <span class="big-note">{detectedNote}</span>
          <span class="freq-readout tabular-nums">
            {detectedFreq ? `${detectedFreq.toFixed(2)} Hz` : '--- Hz'}
            · {centsOffset >= 0 ? `+${Math.round(centsOffset)}` : Math.round(centsOffset)}¢
          </span>
          <span class="status-pill">{tuningStatusText}</span>
        </div>

        {#if chordDetectEnabled && detectedChord}
          <div class="live-chord-banner">
            <span>Detected Chord: <strong>{detectedChord}</strong></span>
            {#if detectedChordNotes.length > 0}
              <span class="chord-notes-mini">({detectedChordNotes.join(' ')})</span>
            {/if}
            <button
              type="button"
              class="banner-add-btn"
              onclick={() => chartStore.addChordToActiveSection(detectedChord!)}
            >
              + Add
            </button>
          </div>
        {/if}

        <!-- ±50 cents SVG needle gauge -->
        <svg class="needle-svg" viewBox="0 0 300 72" role="img" aria-label="Tuning meter needle">
          <line x1="20" y1="48" x2="280" y2="48" stroke="var(--border-strong)" stroke-width="2" />
          <rect x="142" y="38" width="16" height="20" rx="3" fill="var(--color-guide-tone)" opacity="0.25" />
          <line x1="150" y1="26" x2="150" y2="62" stroke="var(--border-strong)" stroke-width="1.5" />
          <text x="20" y="66" class="tick-label">-50¢</text>
          <text x="150" y="66" class="tick-label" text-anchor="middle">0</text>
          <text x="280" y="66" class="tick-label" text-anchor="end">+50¢</text>

          <circle
            cx={150 + (centsOffset / 50) * 130}
            cy="48"
            r="8"
            fill="currentColor"
          />
        </svg>
      {/if}

      <div class="mic-actions">
        <button
          type="button"
          class={['mic-btn', isListening && 'is-listening']}
          onclick={() => (isListening ? stopMic() : startMic())}
        >
          {isListening ? 'Stop Microphone' : 'Start Microphone'}
        </button>

        <button
          type="button"
          class="calib-toggle-btn"
          onclick={() => (showCalibration = !showCalibration)}
        >
          {showCalibration ? 'Hide DSP Settings' : 'Gain & Calibration'}
        </button>
      </div>

      {#if micError}
        <p class="error-banner" role="alert">{micError}</p>
      {/if}
    </div>

    <div class="strings-header">
      <span class="strings-caption">
        {tunerMode === 'target_string' ? 'Click string to target' : 'Strings in tuning (click to target)'}
      </span>
      {#if activeTarget}
        <button
          type="button"
          class={['ref-tone-btn', activeRefString === activeTarget.label && 'is-ringing']}
          onclick={() => playReferenceString(activeTarget.label, activeTarget.freqHz)}
        >
          {activeRefString === activeTarget.label ? `Stop Ref (${activeTarget.label})` : `Ref Tone (${activeTarget.label})`}
        </button>
      {/if}
    </div>

    <div class="strings-row" aria-label="Target strings and tuning status">
      {#each stringTargets as target, idx (target.label)}
        <button
          type="button"
          class={[
            'string-btn',
            (matchedStringLabel === target.label || (tunerMode === 'target_string' && targetStringIndex === idx)) && 'is-matched',
            tunedStrings.includes(target.label) && 'is-tuned',
            activeRefString === target.label && 'is-ringing'
          ]}
          onclick={() => {
            targetStringIndex = idx;
            tunerMode = 'target_string';
          }}
        >
          <strong>{target.label}</strong>
          <span class="tabular-nums">
            {tunedStrings.includes(target.label) ? '✓ Tuned' : `${target.freqHz.toFixed(1)}`}
          </span>
        </button>
      {/each}
    </div>

    {#if showCalibration}
      <section class="dsp-drawer" aria-label="Input gain and noise-floor calibration">
        <div class="dsp-row">
          <label for="a4-slider">A4 Pitch: <strong class="tabular-nums">{a4Hz} Hz</strong></label>
          <input id="a4-slider" type="range" min="415" max="466" step="1" bind:value={a4Hz} />
        </div>

        <div class="dsp-row">
          <label for="gain-slider">Input Gain: <strong class="tabular-nums">{inputGainDb} dB</strong></label>
          <input id="gain-slider" type="range" min="-12" max="24" step="1" bind:value={inputGainDb} />
        </div>

        <div class="dsp-row">
          <label for="gate-slider">Noise Gate: <strong class="tabular-nums">{rmsGateDb} dBFS</strong></label>
          <input id="gate-slider" type="range" min="-75" max="-20" step="1" bind:value={rmsGateDb} />
        </div>

        <div class="meter-footer">
          <span class="tabular-nums">
            Level: {inputLevelDb > -100 ? `${inputLevelDb.toFixed(0)} dBFS` : 'Silent'}
            {#if isClipping}<strong class="clip-badge">CLIP</strong>{/if}
          </span>
          <button
            type="button"
            class="pill-btn"
            disabled={!isListening || isCalibratingNoise}
            onclick={calibrateNoiseFloor}
          >
            {isCalibratingNoise ? 'Sampling silence…' : 'Calibrate Noise Floor'}
          </button>
        </div>
      </section>
    {/if}
  </div>
{/snippet}

{#if inlineMode}
  {#if open}
    <section class="tuner-inline" aria-labelledby="tuner-dialog-title">
      {@render tunerPanel()}
    </section>
  {/if}
{:else}
  <dialog
    bind:this={dialogEl}
    popover="manual"
    class="tuner-dialog"
    aria-labelledby="tuner-dialog-title"
    onclose={handleClose}
  >
    {@render tunerPanel()}
  </dialog>
{/if}

<style>
  .tuner-inline {
    block-size: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    container-type: inline-size;
  }
  .tuner-dialog {
    position: fixed;
    margin: 0;
    inset: auto;
    inset-inline-start: 24px;
    inset-block-end: 24px;
    inline-size: 410px;
    min-inline-size: 300px;
    min-block-size: 350px;
    max-inline-size: min(640px, 95dvw);
    max-block-size: 86dvh;
    padding: 0;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    resize: both;
    overflow: auto;
    container-type: inline-size;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
    z-index: 50;
  }

  .tuner-panel {
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-inline-size: 0;
  }

  .tuner-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
  }

  .tuner-title-wrap {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-inline-size: 0;
  }

  .drag-handle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 26px;
    min-block-size: 26px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    cursor: grab;
    flex-shrink: 0;
  }

  .drag-handle.is-dragging {
    cursor: grabbing;
  }

  .tuner-title {
    font-size: var(--text-section);
    font-weight: 700;
  }

  .tuner-subtitle {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .target-caption {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .strings-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .strings-caption {
    font-size: var(--text-micro);
    font-weight: 600;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .ref-tone-btn {
    min-block-size: 24px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .ref-tone-btn.is-ringing {
    border-color: var(--color-guide-tone);
    color: var(--color-guide-tone);
  }

  .string-btn.is-tuned {
    border-color: var(--color-guide-tone);
  }

  @container (max-width: 340px) {
    .strings-row {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .big-note {
      font-size: 1.75rem;
    }
  }

  .close-btn {
    min-inline-size: 28px;
    min-block-size: 28px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: transparent;
    font-size: 1.1rem;
  }

  .tuner-controls-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .mode-pills {
    display: inline-flex;
    padding: 2px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
  }

  .pill-btn {
    min-block-size: 26px;
    padding-inline: var(--space-2);
    border: 0;
    border-radius: 4px;
    background: transparent;
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .pill-btn.is-active {
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-weight: 600;
  }

  .chord-id-opt-btn {
    min-block-size: 26px;
    padding-inline: 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .chord-id-opt-btn.is-on {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
    font-weight: 600;
  }

  .chord-big {
    font-size: 2rem;
    color: var(--color-accent);
  }

  .chord-alts {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .chord-detect-actions {
    margin-block-start: 4px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .live-chord-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 10px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-pill);
    background-color: var(--surface-active);
    font-size: var(--text-micro);
    color: var(--text-primary);
  }

  .chord-notes-mini {
    color: var(--text-muted);
    font-family: var(--font-mono);
  }

  .banner-add-btn {
    padding: 2px 8px;
    border: 0;
    border-radius: var(--radius-pill);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: 11px;
    font-weight: 700;
  }

  .tuner-select {
    min-block-size: 30px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
  }

  .meter-card {
    padding: var(--space-4);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
  }

  .band-intune { color: var(--color-guide-tone); border-color: var(--color-guide-tone); }
  .band-close { color: var(--color-accent); }
  .band-off { color: var(--color-avoid-note); }
  .band-idle { color: var(--text-muted); }

  .note-readout {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    color: var(--text-primary);
  }

  .big-note {
    font-size: 2.2rem;
    font-weight: 800;
    line-height: 1.05;
  }

  .freq-readout {
    font-family: var(--font-mono);
    font-size: var(--text-meta);
    color: var(--text-secondary);
  }

  .status-pill {
    font-size: var(--text-micro);
    font-weight: 700;
    color: inherit;
  }

  .needle-svg {
    inline-size: 100%;
    max-inline-size: 320px;
  }

  .tick-label {
    font-family: var(--font-mono);
    font-size: 10px;
    fill: var(--text-muted);
  }

  .mic-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .mic-btn {
    min-block-size: 34px;
    padding-inline: var(--space-4);
    border: 0;
    border-radius: var(--radius-pill);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .mic-btn.is-listening {
    background-color: var(--color-avoid-note);
    color: #ffffff;
  }

  .calib-toggle-btn {
    min-block-size: 34px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    font-size: var(--text-meta);
    color: var(--text-primary);
  }

  .error-banner {
    font-size: var(--text-meta);
    color: var(--color-avoid-note);
    text-align: center;
  }

  .strings-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(64px, 1fr));
    gap: var(--space-2);
  }

  .string-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
  }

  .string-btn.is-matched {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
  }

  .string-btn.is-ringing {
    border-color: var(--color-guide-tone);
  }

  .dsp-drawer {
    padding: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-panel);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    font-size: var(--text-meta);
  }

  .dsp-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .meter-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-block-start: var(--space-1);
    border-block-start: 1px solid var(--border-subtle);
  }

  .clip-badge {
    margin-inline-start: 6px;
    padding: 1px 5px;
    border-radius: 3px;
    background-color: var(--color-avoid-note);
    color: #ffffff;
    font-size: 0.65rem;
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .tuner-panel {
      padding: 12px 12px 20px;
      gap: 12px;
      max-inline-size: 640px;
      margin-inline: auto;
    }

    .tuner-controls-bar {
      gap: 8px;
    }

    .pill-btn,
    .chord-id-opt-btn,
    .ref-tone-btn {
      min-block-size: 36px;
      padding-inline: 10px;
      font-size: 0.78rem;
    }

    .mic-btn,
    .calib-toggle-btn {
      min-block-size: 44px;
      flex: 1 1 140px;
    }

    .mic-actions {
      inline-size: 100%;
    }

    .strings-row {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }

    .string-btn {
      min-block-size: 52px;
      justify-content: center;
      gap: 2px;
      font-size: 0.8125rem;
    }

    .tuner-select {
      font-size: 16px;
      min-block-size: 38px;
    }
  }
</style>

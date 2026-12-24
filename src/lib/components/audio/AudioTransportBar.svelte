<script lang="ts">
  import {
    GUITAR_VOICE_PROFILES,
    type GuitarVoiceId,
    type MetronomeSoundId,
    type MetronomeSubdivision
  } from '../../engine/audioSynth';
  import { COMPAS_PRESETS } from '../../engine/compasEngine';
  import {
    FINGERSTYLE_PATTERN_OPTIONS,
    type FingerstylePatternId
  } from '../../engine/fingerstyleEngine';
  import { i18nStore } from '../../i18n/i18nStore.svelte';
  import { audioStore, type GroovePreset } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';

  const GROOVE_OPTIONS: { id: GroovePreset; label: string }[] = [
    { id: 'song_feel', label: 'Song Feel (Original)' },
    { id: 'plain', label: 'None (Plain Chords)' },
    { id: 'jazz_swing', label: 'Jazz Swing' },
    { id: 'bossa_nova', label: 'Bossa Nova' },
    { id: 'straight_comp', label: 'Straight Comp' },
    { id: 'arpeggio', label: 'Arpeggio' },
    { id: 'euclidean', label: 'Euclidean' }
  ];

  const VOICE_OPTIONS = Object.values(GUITAR_VOICE_PROFILES);

  let metroPopoverOpen = $state(false);

  const pausedChord = $derived.by(() => {
    if (!audioStore.canResume || !audioStore.pausedChordId) return null;
    return chartStore.allChords.find((c) => c.id === audioStore.pausedChordId) ?? null;
  });

  const selectedStartChord = $derived.by(() => {
    const chords = chartStore.allChords;
    const idx = chords.findIndex((c) => c.id === chartStore.selectedChordId);
    return idx > 0 ? chords[idx] : null;
  });

  function handlePlayToggle() {
    audioStore.togglePlay(
      () => chartStore.allChords,
      () => chartStore.project.meta.bpm,
      () => chartStore.project.settings.tuning,
      chartStore.selectedChordId
    );
  }

  function handleRestartFromBar1() {
    const first = chartStore.allChords[0];
    if (first) {
      chartStore.selectChord(first.id);
    }
    if (audioStore.isPlaying && first) {
      audioStore.jumpToChord(first.id, () => chartStore.allChords);
    } else {
      audioStore.stopTransport();
    }
  }

  function handleBpmInput(e: Event) {
    const val = Number((e.currentTarget as HTMLInputElement).value);
    if (!Number.isNaN(val)) {
      chartStore.setBpm(val);
    }
  }

  function handleGrooveChange(e: Event) {
    const target = e.currentTarget as HTMLSelectElement;
    audioStore.setGroove(target.value as GroovePreset);
  }

  function handleCountInChange(e: Event) {
    const target = e.currentTarget as HTMLSelectElement;
    audioStore.setCountInBars(Number(target.value) as 0 | 1 | 2);
  }

  function handleMetroToggle() {
    audioStore.toggleMetronome(() => chartStore.project.meta.bpm);
  }

  function handleTapTempo() {
    audioStore.recordTapTempo((nextBpm) => chartStore.setBpm(nextBpm));
  }
</script>

<div class="transport-shell">
  {#if metroPopoverOpen}
    <div class="metro-popover" role="dialog" aria-label="Metronome and tone controls">
      <div class="metro-pop-head">
        <strong>Metronome &amp; Guitar Mix</strong>
        <button type="button" class="pop-close-btn" onclick={() => (metroPopoverOpen = false)}>
          Done
        </button>
      </div>

      <div class="metro-pop-grid">
        <div class="pop-field">
          <label for="d-metro-sound" class="field-label">Click Sound</label>
          <select
            id="d-metro-sound"
            class="transport-select"
            value={audioStore.metroSound}
            onchange={(e) =>
              audioStore.setMetroSound((e.currentTarget as HTMLSelectElement).value as MetronomeSoundId)}
          >
            <option value="woodblock">Woodblock</option>
            <option value="rimshot">Rimshot</option>
            <option value="hihat">Hi-Hat</option>
            <option value="beep">Soft Beep</option>
          </select>
        </div>

        <div class="pop-field">
          <label for="d-metro-subdiv" class="field-label">Subdivision</label>
          <select
            id="d-metro-subdiv"
            class="transport-select"
            value={audioStore.metroSubdiv}
            onchange={(e) =>
              audioStore.setMetroSubdiv(
                (e.currentTarget as HTMLSelectElement).value as MetronomeSubdivision
              )}
          >
            <option value="quarter">Quarter (1/4)</option>
            <option value="eighth">Eighths (1/8)</option>
            <option value="triplet">Triplets</option>
          </select>
        </div>

        <div class="pop-field">
          <label for="d-metro-vol" class="field-label tabular-nums">
            Metro Vol {Math.round(audioStore.metroVolume * 100)}%
          </label>
          <input
            id="d-metro-vol"
            type="range"
            min="0"
            max="100"
            class="mix-range"
            value={Math.round(audioStore.metroVolume * 100)}
            oninput={(e) =>
              audioStore.setMetroVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
          />
        </div>

        <div class="pop-toggles">
          <button
            type="button"
            class={['loop-btn', audioStore.metroAccent && 'is-active']}
            aria-pressed={audioStore.metroAccent}
            onclick={() => audioStore.toggleMetroAccent()}
          >
            Accent Beat 1
          </button>
          <button
            type="button"
            class={['loop-btn', audioStore.metroSyncWithSong && 'is-active']}
            aria-pressed={audioStore.metroSyncWithSong}
            onclick={() => audioStore.toggleMetroSyncWithSong()}
          >
            Sync w/ Song
          </button>
          <button type="button" class="loop-btn" onclick={handleTapTempo}>
            Tap Tempo
          </button>
        </div>
      </div>
    </div>
  {/if}

<div class="transport-bar" role="region" aria-label="Playback transport">
  <div class="transport-cluster">
    <button
      type="button"
      class="transport-btn"
      aria-label="Jump to bar 1"
      title="Jump to bar 1"
      onclick={handleRestartFromBar1}
    >
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <rect x="4" y="5" width="2.5" height="14" />
        <polygon points="19,5 9,12 19,19" />
      </svg>
    </button>

    <button
      type="button"
      class="transport-btn"
      aria-label="Stop and reset playhead"
      onclick={() => audioStore.stopTransport()}
    >
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <rect x="5" y="5" width="14" height="14" rx="2" />
      </svg>
    </button>

    <button
      type="button"
      class="play-btn"
      data-tour="transport-play"
      aria-label={audioStore.isPlaying ? 'Pause progression' : 'Play progression'}
      aria-pressed={audioStore.isPlaying}
      onclick={handlePlayToggle}
    >
      {#if audioStore.isPlaying}
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4" height="16" rx="1" />
          <rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
        <span>{i18nStore.t('pause')}</span>
      {:else}
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="6,4 20,12 6,20" />
        </svg>
        <span>
          {#if audioStore.canResume}
            {pausedChord ? `Resume · ${pausedChord.symbol}` : 'Resume'}
          {:else if selectedStartChord}
            {`${i18nStore.t('play')} · ${selectedStartChord.symbol}`}
          {:else}
            {i18nStore.t('play')}
          {/if}
        </span>
      {/if}
    </button>

      <button
        type="button"
        class={['transport-btn', audioStore.isMuted && 'is-muted']}
        aria-label={audioStore.isMuted ? 'Unmute playback' : 'Mute playback'}
        title={audioStore.isMuted ? 'Unmute' : 'Mute'}
        aria-pressed={audioStore.isMuted}
        onclick={() => audioStore.toggleMute()}
      >
        {#if audioStore.isMuted}
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        {:else}
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
        {/if}
      </button>

    <div class="beat-leds" aria-label="Beat indicator">
      {#each Array.from({ length: audioStore.activeCompas.beatsPerBar }, (_, i) => i + 1) as beat (beat)}
        <span
          class={[
            'beat-led',
            ((audioStore.isPlaying && audioStore.activeBeat === beat) ||
              (audioStore.metroIsRunning && audioStore.metroBeat === beat)) &&
              'is-lit',
            audioStore.activeCompas.accentBeats.includes(beat) && 'is-downbeat'
          ]}
        ></span>
      {/each}
    </div>

    <div class="metro-inline-group" role="group" aria-label="Metronome controls">
      <button
        type="button"
        class={['loop-btn', audioStore.metroIsRunning && 'is-active']}
        aria-pressed={audioStore.metroIsRunning}
        title="Start or stop standalone metronome"
        onclick={handleMetroToggle}
      >
        ♩ {audioStore.metroIsRunning ? 'Metro On' : 'Metro'}
      </button>
      <button
        type="button"
        class="loop-btn"
        title="Tap tempo"
        onclick={handleTapTempo}
      >
        Tap
      </button>
      <button
        type="button"
        class={['transport-btn', metroPopoverOpen && 'is-active']}
        aria-label="Metronome settings"
        aria-expanded={metroPopoverOpen}
        title="Metronome sound, subdivision & sync settings"
        onclick={() => (metroPopoverOpen = !metroPopoverOpen)}
      >
        ⚙
      </button>
    </div>
  </div>

  <div class="transport-cluster transport-timing">
    <div class="bpm-stepper" role="group" aria-label="Tempo in BPM">
      <button
        type="button"
        class="stepper-btn"
        aria-label="Decrease BPM"
        onclick={() => chartStore.setBpm(chartStore.project.meta.bpm - 2)}
      >
        −
      </button>
      <label for="transport-bpm" class="visually-hidden">Beats per minute</label>
      <input
        id="transport-bpm"
        type="number"
        min="40"
        max="240"
        class="bpm-input tabular-nums"
        value={chartStore.project.meta.bpm}
        onchange={handleBpmInput}
      />
      <span class="bpm-unit">BPM</span>
      <button
        type="button"
        class="stepper-btn"
        aria-label="Increase BPM"
        onclick={() => chartStore.setBpm(chartStore.project.meta.bpm + 2)}
      >
        +
      </button>
    </div>

    <div class="transport-field">
      <label for="compas-select" class="field-label">{i18nStore.t('meter')}</label>
      <select
        id="compas-select"
        class="transport-select"
        value={audioStore.compasId}
        onchange={(e) => audioStore.setCompasId((e.currentTarget as HTMLSelectElement).value)}
      >
        {#each COMPAS_PRESETS as c (c.id)}
          <option value={c.id}>{c.name}</option>
        {/each}
      </select>
    </div>

    <div class="transport-field">
      <label for="countin-select" class="field-label">{i18nStore.t('countIn')}</label>
      <select
        id="countin-select"
        class="transport-select"
        value={audioStore.countInBars}
        onchange={handleCountInChange}
      >
        <option value={0}>Off</option>
        <option value={1}>1 Bar</option>
        <option value={2}>2 Bars</option>
      </select>
    </div>
  </div>

  <div class="transport-cluster transport-settings">
    <button
      type="button"
      class={['loop-btn', audioStore.loopEnabled && 'is-active']}
      aria-pressed={audioStore.loopEnabled}
      onclick={() => audioStore.toggleLoop()}
    >
      {i18nStore.t('loop')}
    </button>

    <button
      type="button"
      class={['loop-btn', audioStore.bassTrackEnabled && 'is-active']}
      aria-pressed={audioStore.bassTrackEnabled}
      onclick={() => audioStore.toggleBassTrack()}
    >
      {i18nStore.t('bass')}
    </button>

    <div class="transport-field">
      <label for="voice-select" class="field-label">Voice</label>
      <select
        id="voice-select"
        class="transport-select"
        value={audioStore.voice}
        onchange={(e) => audioStore.setVoice((e.currentTarget as HTMLSelectElement).value as GuitarVoiceId)}
      >
        {#each VOICE_OPTIONS as v (v.id)}
          <option value={v.id}>{v.label}</option>
        {/each}
      </select>
    </div>

    <div class="transport-field">
      <label for="groove-select" class="field-label">{i18nStore.t('groove')}</label>
      <select
        id="groove-select"
        class="transport-select"
        value={audioStore.groove}
        onchange={handleGrooveChange}
      >
        {#each GROOVE_OPTIONS as g (g.id)}
          <option value={g.id}>{g.label}</option>
        {/each}
      </select>
    </div>

    {#if uiStore.fingerstyleEnabled}
      <div class="transport-field">
        <label for="fingerstyle-pattern-select" class="field-label">Style</label>
        <select
          id="fingerstyle-pattern-select"
          class="transport-select"
          value={audioStore.fingerstylePattern}
          onchange={(e) =>
            audioStore.setFingerstylePattern(
              (e.currentTarget as HTMLSelectElement).value as FingerstylePatternId
            )}
        >
          {#each FINGERSTYLE_PATTERN_OPTIONS as opt (opt.id)}
            <option value={opt.id}>{opt.shortLabel}</option>
          {/each}
        </select>
      </div>
    {/if}

    <div class="mix-sliders" role="group" aria-label="Guitar volume and room warmth">
      <label class="slider-chip" title="Guitar Volume">
        <span class="field-label">Vol</span>
        <input
          type="range"
          min="0"
          max="100"
          class="mix-range"
          aria-label="Guitar volume"
          value={Math.round(audioStore.volume * 100)}
          oninput={(e) =>
            audioStore.setVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
        />
      </label>
      <label class="slider-chip" title="Room Warmth">
        <span class="field-label">Warmth</span>
        <input
          type="range"
          min="0"
          max="100"
          class="mix-range"
          aria-label="Room warmth"
          value={Math.round(audioStore.warmth * 100)}
          oninput={(e) =>
            audioStore.setWarmth(Number((e.currentTarget as HTMLInputElement).value) / 100)}
        />
      </label>
    </div>
  </div>
</div>
</div>

<style>
  .transport-shell {
    position: relative;
  }

  .metro-popover {
    position: absolute;
    inset-block-end: calc(100% + 6px);
    inset-inline-start: var(--space-4);
    z-index: 45;
    min-inline-size: min(460px, calc(100dvw - 32px));
    padding: 12px 14px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    background-color: var(--surface-elevated);
    box-shadow: var(--shadow-lg);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .metro-pop-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: var(--text-meta);
    color: var(--text-primary);
  }

  .pop-close-btn {
    min-block-size: 26px;
    padding-inline: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-micro);
    font-weight: 600;
  }

  .metro-pop-grid {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
  }

  .pop-field {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .pop-toggles {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    inline-size: 100%;
  }

  .metro-inline-group {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .mix-sliders {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }

  .slider-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .mix-range {
    inline-size: 66px;
    accent-color: var(--color-accent);
    cursor: pointer;
  }

  .transport-btn.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
  }
  .transport-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px var(--space-4);
    min-block-size: var(--transport-height);
    padding-inline: var(--space-4);
    padding-block: var(--space-2);
    background-color: var(--surface-panel);
    border-block-start: 1px solid var(--border-subtle);
  }

  .transport-cluster {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    min-inline-size: 0;
  }

  .transport-btn.is-muted {
    border-color: var(--color-avoid-note);
    color: var(--color-avoid-note);
  }

  .transport-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 32px;
    min-block-size: 32px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
  }

  .transport-btn:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .play-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-block-size: 34px;
    padding-inline: var(--space-4);
    border: 0;
    border-radius: var(--radius-pill);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .beat-leds {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding-inline-start: var(--space-2);
  }

  .beat-led {
    inline-size: 7px;
    block-size: 7px;
    border-radius: var(--radius-pill);
    background-color: var(--border-strong);
    transition: background-color 80ms ease;
  }

  .beat-led.is-lit {
    background-color: var(--color-playhead);
  }

  .beat-led.is-downbeat.is-lit {
    transform: scale(1.2);
  }

  .transport-field {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  .field-label {
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .transport-select {
    min-block-size: 30px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
    color: var(--text-primary);
  }

  .loop-btn {
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
    font-weight: 500;
    color: var(--text-secondary);
  }

  .loop-btn.is-active {
    background-color: var(--surface-active);
    border-color: var(--color-accent);
    color: var(--text-primary);
    font-weight: 600;
  }

  .bpm-stepper {
    display: inline-flex;
    align-items: center;
    min-block-size: 30px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    overflow: hidden;
  }

  .stepper-btn {
    min-inline-size: 24px;
    min-block-size: 28px;
    border: 0;
    background: transparent;
    color: var(--text-secondary);
    font-weight: 600;
  }

  .stepper-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .bpm-input {
    inline-size: 3em;
    border: 0;
    background: transparent;
    text-align: center;
    font-size: var(--text-meta);
    font-weight: 600;
    color: var(--text-primary);
    -moz-appearance: textfield;
    appearance: textfield;
  }

  .bpm-input::-webkit-inner-spin-button,
  .bpm-input::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  .bpm-unit {
    padding-inline-end: 6px;
    font-size: var(--text-micro);
    color: var(--text-muted);
  }
</style>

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
    { id: 'song_feel', label: 'Song Feel' },
    { id: 'plain', label: 'Plain Chords' },
    { id: 'jazz_swing', label: 'Jazz Swing' },
    { id: 'bossa_nova', label: 'Bossa Nova' },
    { id: 'straight_comp', label: 'Straight Comp' },
    { id: 'arpeggio', label: 'Arpeggio' },
    { id: 'euclidean', label: 'Euclidean' }
  ];

  const VOICE_OPTIONS = Object.values(GUITAR_VOICE_PROFILES);

  let studioPopoverOpen = $state(false);
  let shellEl: HTMLDivElement | undefined = $state();

  const pausedChord = $derived.by(() => {
    if (!audioStore.canResume || !audioStore.pausedChordId) return null;
    return chartStore.allChords.find((c) => c.id === audioStore.pausedChordId) ?? null;
  });

  const selectedStartChord = $derived.by(() => {
    const chords = chartStore.allChords;
    const idx = chords.findIndex((c) => c.id === chartStore.selectedChordId);
    return idx > 0 ? chords[idx] : null;
  });

  const currentBeatNumber = $derived(
    audioStore.isPlaying
      ? audioStore.activeBeat
      : audioStore.metroIsRunning
        ? audioStore.metroBeat
        : 1
  );

  const beatsPerBar = $derived(audioStore.activeCompas.beatsPerBar || 4);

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

  function handleWindowPointerDown(e: PointerEvent) {
    if (!studioPopoverOpen || !shellEl) return;
    if (!shellEl.contains(e.target as Node)) {
      studioPopoverOpen = false;
    }
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && studioPopoverOpen) {
      studioPopoverOpen = false;
    }
  }
</script>

<svelte:window onpointerdown={handleWindowPointerDown} onkeydown={handleWindowKeydown} />

<div bind:this={shellEl} class="transport-shell">
  {#if studioPopoverOpen}
    <div class="studio-popover" role="dialog" aria-label="Metronome, count-in, and tone controls">
      <div class="popover-head">
        <span class="popover-title">Metronome &amp; Guitar Studio</span>
        <button type="button" class="pop-done-btn" onclick={() => (studioPopoverOpen = false)}>
          Done
        </button>
      </div>

      <div class="popover-grid">
        <div class="pop-col">
          <div class="pop-section-label">Metronome &amp; Count-in</div>
          <div class="pop-row">
            <label for="d-metro-sound" class="pop-label">Click</label>
            <select
              id="d-metro-sound"
              class="pop-select"
              value={audioStore.metroSound}
              onchange={(e) =>
                audioStore.setMetroSound(
                  (e.currentTarget as HTMLSelectElement).value as MetronomeSoundId
                )}
            >
              <option value="woodblock">Woodblock</option>
              <option value="rimshot">Rimshot</option>
              <option value="hihat">Hi-Hat</option>
              <option value="beep">Soft Beep</option>
            </select>
          </div>

          <div class="pop-row">
            <label for="d-metro-subdiv" class="pop-label">Subdiv</label>
            <select
              id="d-metro-subdiv"
              class="pop-select"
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

          <div class="pop-row">
            <label for="d-countin-select" class="pop-label">{i18nStore.t('countIn')}</label>
            <select
              id="d-countin-select"
              class="pop-select"
              value={audioStore.countInBars}
              onchange={handleCountInChange}
            >
              <option value={0}>Off</option>
              <option value={1}>1 Bar</option>
              <option value={2}>2 Bars</option>
            </select>
          </div>

          <div class="pop-row">
            <label for="d-metro-vol" class="pop-label tabular-nums">
              Click Vol {Math.round(audioStore.metroVolume * 100)}%
            </label>
            <input
              id="d-metro-vol"
              type="range"
              min="0"
              max="100"
              class="studio-range"
              value={Math.round(audioStore.metroVolume * 100)}
              oninput={(e) =>
                audioStore.setMetroVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
            />
          </div>

          <div class="pop-chip-row">
            <button
              type="button"
              class={['chip-toggle', audioStore.metroAccent && 'is-active']}
              aria-pressed={audioStore.metroAccent}
              onclick={() => audioStore.toggleMetroAccent()}
            >
              Accent Beat 1
            </button>
            <button
              type="button"
              class={['chip-toggle', audioStore.metroSyncWithSong && 'is-active']}
              aria-pressed={audioStore.metroSyncWithSong}
              onclick={() => audioStore.toggleMetroSyncWithSong()}
            >
              Sync w/ Song
            </button>
          </div>
        </div>

        <div class="pop-col">
          <div class="pop-section-label">Warm DSP Mix &amp; Fingerstyle</div>
          <div class="pop-row">
            <label for="d-pop-vol" class="pop-label tabular-nums">
              Guitar Vol {Math.round(audioStore.volume * 100)}%
            </label>
            <input
              id="d-pop-vol"
              type="range"
              min="0"
              max="100"
              class="studio-range"
              value={Math.round(audioStore.volume * 100)}
              oninput={(e) =>
                audioStore.setVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
            />
          </div>

          <div class="pop-row">
            <label for="d-pop-warmth" class="pop-label tabular-nums">
              Room Warmth {Math.round(audioStore.warmth * 100)}%
            </label>
            <input
              id="d-pop-warmth"
              type="range"
              min="0"
              max="100"
              class="studio-range"
              value={Math.round(audioStore.warmth * 100)}
              oninput={(e) =>
                audioStore.setWarmth(Number((e.currentTarget as HTMLInputElement).value) / 100)}
            />
          </div>

          <div class="pop-row">
            <label for="d-pop-fstyle" class="pop-label">Fingerstyle</label>
            <select
              id="d-pop-fstyle"
              class="pop-select"
              value={audioStore.fingerstylePattern}
              onchange={(e) =>
                audioStore.setFingerstylePattern(
                  (e.currentTarget as HTMLSelectElement).value as FingerstylePatternId
                )}
            >
              {#each FINGERSTYLE_PATTERN_OPTIONS as opt (opt.id)}
                <option value={opt.id}>{opt.label}</option>
              {/each}
            </select>
          </div>

          <div class="pop-chip-row">
            <button
              type="button"
              class={['chip-toggle', uiStore.fingerstyleEnabled && 'is-active']}
              aria-pressed={uiStore.fingerstyleEnabled}
              onclick={() => uiStore.toggleFingerstyle()}
            >
              ♪ Melody Notation: {uiStore.fingerstyleEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </div>
    </div>
  {/if}

  <div class="transport-bar" role="region" aria-label="Playback transport">
    <!-- Zone 1: Transport & Metronome -->
    <div class="zone zone-left">
      <div class="seg-capsule" role="group" aria-label="Playhead controls">
        <button
          type="button"
          class="seg-icon-btn"
          aria-label="Jump to bar 1"
          title="Jump to bar 1"
          onclick={handleRestartFromBar1}
        >
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <rect x="4" y="5" width="2.5" height="14" />
            <polygon points="19,5 9,12 19,19" />
          </svg>
        </button>
        <span class="seg-div" aria-hidden="true"></span>
        <button
          type="button"
          class="seg-icon-btn"
          aria-label="Stop and reset playhead"
          title="Stop"
          onclick={() => audioStore.stopTransport()}
        >
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <rect x="5" y="5" width="14" height="14" rx="2" />
          </svg>
        </button>
      </div>

      <button
        type="button"
        class="play-btn"
        data-tour="transport-play"
        aria-label={audioStore.isPlaying ? 'Pause progression' : 'Play progression'}
        aria-pressed={audioStore.isPlaying}
        onclick={handlePlayToggle}
      >
        {#if audioStore.isPlaying}
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
          <span class="play-text">{i18nStore.t('pause')}</span>
        {:else}
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6,4 20,12 6,20" />
          </svg>
          <span class="play-text">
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

      <!-- Smart fixed-width beat readout (never bloats on 12/8 meters) -->
      <div class="beat-pill" aria-label={`Beat ${currentBeatNumber} of ${beatsPerBar}`}>
        {#if beatsPerBar <= 4}
          {#each Array.from({ length: beatsPerBar }, (_, i) => i + 1) as beat (beat)}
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
        {:else}
          <span
            class={[
              'beat-led',
              (audioStore.isPlaying || audioStore.metroIsRunning) && 'is-lit',
              audioStore.activeCompas.accentBeats.includes(currentBeatNumber) && 'is-downbeat'
            ]}
          ></span>
          <span class="beat-count tabular-nums">
            {audioStore.isPlaying || audioStore.metroIsRunning
              ? `${currentBeatNumber}/${beatsPerBar}`
              : `1/${beatsPerBar}`}
          </span>
        {/if}
      </div>

      <!-- Segmented Metronome Pill -->
      <div class="seg-capsule" role="group" aria-label="Metronome">
        <button
          type="button"
          class={['seg-btn', audioStore.metroIsRunning && 'is-active']}
          aria-pressed={audioStore.metroIsRunning}
          title="Start or stop metronome"
          onclick={handleMetroToggle}
        >
          ♩ {audioStore.metroIsRunning ? 'On' : 'Metro'}
        </button>
        <span class="seg-div" aria-hidden="true"></span>
        <button
          type="button"
          class="seg-btn"
          title="Tap tempo"
          onclick={handleTapTempo}
        >
          Tap
        </button>
        <span class="seg-div" aria-hidden="true"></span>
        <button
          type="button"
          class={['seg-icon-btn', studioPopoverOpen && 'is-active']}
          aria-label="Metronome, count-in, and studio mix settings"
          aria-expanded={studioPopoverOpen}
          title="Metronome, count-in & studio settings"
          onclick={() => (studioPopoverOpen = !studioPopoverOpen)}
        >
          ⚙
        </button>
      </div>
    </div>

    <span class="zone-divider" aria-hidden="true"></span>

    <!-- Zone 2: Tempo & Meter -->
    <div class="zone zone-timing">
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

      <label for="compas-select" class="visually-hidden">{i18nStore.t('meter')}</label>
      <select
        id="compas-select"
        class="compact-select meter-select"
        title="Meter / Compás"
        value={audioStore.compasId}
        onchange={(e) => audioStore.setCompasId((e.currentTarget as HTMLSelectElement).value)}
      >
        {#each COMPAS_PRESETS as c (c.id)}
          <option value={c.id}>{c.name}</option>
        {/each}
      </select>
    </div>

    <span class="zone-divider" aria-hidden="true"></span>

    <!-- Zone 3: Guitar Tone, Groove & Live Mix -->
    <div class="zone zone-tone">
      <div class="seg-capsule" role="group" aria-label="Loop and bass toggles">
        <button
          type="button"
          class={['seg-btn', audioStore.loopEnabled && 'is-active']}
          aria-pressed={audioStore.loopEnabled}
          title="Loop progression"
          onclick={() => audioStore.toggleLoop()}
        >
          {i18nStore.t('loop')}
        </button>
        <span class="seg-div" aria-hidden="true"></span>
        <button
          type="button"
          class={['seg-btn', audioStore.bassTrackEnabled && 'is-active']}
          aria-pressed={audioStore.bassTrackEnabled}
          title="Walking bass track"
          onclick={() => audioStore.toggleBassTrack()}
        >
          {i18nStore.t('bass')}
        </button>
      </div>

      <label for="voice-select" class="visually-hidden">Guitar Voice</label>
      <select
        id="voice-select"
        class="compact-select voice-select"
        title="Guitar Voice"
        value={audioStore.voice}
        onchange={(e) =>
          audioStore.setVoice((e.currentTarget as HTMLSelectElement).value as GuitarVoiceId)}
      >
        {#each VOICE_OPTIONS as v (v.id)}
          <option value={v.id}>{v.label}</option>
        {/each}
      </select>

      {#if uiStore.fingerstyleEnabled}
        <label for="fingerstyle-pattern-select" class="visually-hidden">Fingerstyle Style</label>
        <select
          id="fingerstyle-pattern-select"
          class="compact-select style-select"
          title="Fingerstyle Pattern"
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
      {:else}
        <label for="groove-select" class="visually-hidden">{i18nStore.t('groove')}</label>
        <select
          id="groove-select"
          class="compact-select groove-select"
          title="Groove Feel"
          value={audioStore.groove}
          onchange={handleGrooveChange}
        >
          {#each GROOVE_OPTIONS as g (g.id)}
            <option value={g.id}>{g.label}</option>
          {/each}
        </select>
      {/if}

      <div class="mix-capsule" role="group" aria-label="Volume and Room Warmth">
        <button
          type="button"
          class={['mute-icon-btn', audioStore.isMuted && 'is-muted']}
          aria-label={audioStore.isMuted ? 'Unmute playback' : 'Mute playback'}
          title={audioStore.isMuted ? 'Unmute' : 'Mute'}
          aria-pressed={audioStore.isMuted}
          onclick={() => audioStore.toggleMute()}
        >
          {#if audioStore.isMuted}
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          {:else}
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            </svg>
          {/if}
        </button>

        <label class="range-pair" title={`Volume: ${Math.round(audioStore.volume * 100)}%`}>
          <span class="range-label">Vol</span>
          <input
            type="range"
            min="0"
            max="100"
            class="studio-range"
            aria-label="Guitar volume"
            value={Math.round(audioStore.volume * 100)}
            oninput={(e) =>
              audioStore.setVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
          />
        </label>

        <span class="seg-div" aria-hidden="true"></span>

        <label class="range-pair" title={`Room Warmth: ${Math.round(audioStore.warmth * 100)}%`}>
          <span class="range-label">Warm</span>
          <input
            type="range"
            min="0"
            max="100"
            class="studio-range"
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

  .transport-bar {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    block-size: 52px;
    padding-inline: 14px;
    background-color: var(--surface-panel);
    border-block-start: 1px solid var(--border-subtle);
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
  }

  .transport-bar::-webkit-scrollbar {
    display: none;
  }

  .zone {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 7px;
    min-inline-size: 0;
  }

  .zone-left {
    flex: 0 0 auto;
  }

  .zone-timing {
    flex: 0 1 auto;
  }

  .zone-tone {
    flex: 1 1 auto;
    justify-content: flex-end;
  }

  .zone-divider {
    flex: 0 0 1px;
    inline-size: 1px;
    block-size: 20px;
    background-color: var(--border-subtle);
  }

  /* Segmented button capsules */
  .seg-capsule {
    display: inline-flex;
    align-items: center;
    block-size: 30px;
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    background-color: var(--surface-card);
    overflow: hidden;
    flex-shrink: 0;
  }

  .seg-div {
    inline-size: 1px;
    block-size: 16px;
    background-color: var(--border-subtle);
    flex-shrink: 0;
  }

  .seg-icon-btn,
  .seg-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    block-size: 100%;
    border: 0;
    background: transparent;
    color: var(--text-secondary);
    font-size: var(--text-micro);
    font-weight: 600;
    white-space: nowrap;
    transition: background-color 120ms ease, color 120ms ease;
  }

  .seg-icon-btn {
    min-inline-size: 28px;
    padding-inline: 6px;
  }

  .seg-btn {
    padding-inline: 9px;
  }

  .seg-icon-btn:hover,
  .seg-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .seg-icon-btn.is-active,
  .seg-btn.is-active {
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  .play-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    block-size: 30px;
    padding-inline: 13px;
    border: 0;
    border-radius: var(--radius-pill);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .play-text {
    max-inline-size: 110px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .beat-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    block-size: 24px;
    padding-inline: 7px;
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    border: 1px solid var(--border-subtle);
    flex-shrink: 0;
  }

  .beat-led {
    inline-size: 6px;
    block-size: 6px;
    border-radius: var(--radius-pill);
    background-color: var(--border-strong);
    transition: background-color 70ms ease, transform 70ms ease;
  }

  .beat-led.is-lit {
    background-color: var(--color-playhead);
  }

  .beat-led.is-downbeat.is-lit {
    transform: scale(1.25);
  }

  .beat-count {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-secondary);
    line-height: 1;
  }

  .bpm-stepper {
    display: inline-flex;
    align-items: center;
    block-size: 30px;
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    background-color: var(--surface-card);
    overflow: hidden;
    flex-shrink: 0;
  }

  .stepper-btn {
    min-inline-size: 23px;
    block-size: 100%;
    border: 0;
    background: transparent;
    color: var(--text-secondary);
    font-weight: 700;
  }

  .stepper-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .bpm-input {
    inline-size: 2.8em;
    border: 0;
    background: transparent;
    text-align: center;
    font-size: var(--text-meta);
    font-weight: 700;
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
    padding-inline-end: 5px;
    font-size: 10px;
    font-weight: 600;
    color: var(--text-muted);
  }

  .compact-select {
    block-size: 30px;
    padding-inline: 8px 6px;
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-primary);
    min-inline-size: 84px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .meter-select {
    max-inline-size: 126px;
  }

  .voice-select {
    max-inline-size: 122px;
  }

  .groove-select,
  .style-select {
    max-inline-size: 118px;
  }

  /* Compact Audio Mix Capsule with custom slim slider styling */
  .mix-capsule {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    block-size: 30px;
    padding-inline: 6px 9px;
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    background-color: var(--surface-card);
    flex-shrink: 0;
  }

  .mute-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 22px;
    block-size: 22px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--text-secondary);
  }

  .mute-icon-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .mute-icon-btn.is-muted {
    color: var(--color-avoid-note);
  }

  .range-pair {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
  }

  .range-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    user-select: none;
  }

  .studio-range {
    -webkit-appearance: none;
    appearance: none;
    inline-size: 52px;
    block-size: 4px;
    border-radius: 9999px;
    background: var(--border-strong);
    cursor: pointer;
    outline: none;
  }

  .studio-range::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    inline-size: 11px;
    block-size: 11px;
    border-radius: 50%;
    background: var(--color-accent);
    border: 1.5px solid var(--surface-card);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
    cursor: pointer;
  }

  .studio-range::-moz-range-thumb {
    inline-size: 11px;
    block-size: 11px;
    border-radius: 50%;
    background: var(--color-accent);
    border: 1.5px solid var(--surface-card);
    cursor: pointer;
  }

  /* Studio & Metronome Popover */
  .studio-popover {
    position: absolute;
    inset-block-end: calc(100% + 8px);
    inset-inline-start: 14px;
    z-index: 48;
    inline-size: min(560px, calc(100dvw - 28px));
    padding: 14px 16px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    background-color: var(--surface-elevated);
    box-shadow: var(--shadow-lg);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .popover-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .popover-title {
    font-size: var(--text-meta);
    font-weight: 700;
    color: var(--text-primary);
  }

  .pop-done-btn {
    min-block-size: 26px;
    padding-inline: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-micro);
    font-weight: 600;
  }

  .popover-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .pop-col {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .pop-section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .pop-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .pop-label {
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .pop-select {
    min-inline-size: 124px;
    block-size: 28px;
    padding-inline: 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-micro);
    font-weight: 600;
  }

  .pop-col .studio-range {
    inline-size: 110px;
  }

  .pop-chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-block-start: 2px;
  }

  .chip-toggle {
    min-block-size: 28px;
    padding-inline: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: var(--text-micro);
    font-weight: 600;
  }

  .chip-toggle.is-active {
    background-color: var(--surface-active);
    border-color: var(--color-accent);
    color: var(--text-primary);
  }
</style>

<script lang="ts">
  import { GUITAR_VOICE_PROFILES, type GuitarVoiceId } from '../../engine/audioSynth';
  import { COMPAS_PRESETS } from '../../engine/compasEngine';
  import { i18nStore } from '../../i18n/i18nStore.svelte';
  import { audioStore, type GroovePreset } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';

  const GROOVE_OPTIONS: { id: GroovePreset; label: string }[] = [
    { id: 'song_feel', label: 'Song Feel' },
    { id: 'plain', label: 'Plain' },
    { id: 'jazz_swing', label: 'Jazz Swing' },
    { id: 'bossa_nova', label: 'Bossa Nova' },
    { id: 'straight_comp', label: 'Straight' },
    { id: 'arpeggio', label: 'Arpeggio' },
    { id: 'euclidean', label: 'Euclidean' }
  ];

  const VOICE_OPTIONS = Object.values(GUITAR_VOICE_PROFILES);

  let audioSheetOpen = $state(false);

  const activeChordLabel = $derived.by(() => {
    const active =
      chartStore.allChords.find((c) => c.id === audioStore.activeChordId) ??
      chartStore.selectedChord ??
      chartStore.allChords[0];
    if (!active) return 'No chords yet';
    return `${active.symbol} · ${audioStore.groove.replace('_', ' ')}`;
  });

  function handlePlayToggle() {
    audioStore.togglePlay(
      () => chartStore.allChords,
      () => chartStore.project.meta.bpm,
      () => chartStore.project.settings.tuning,
      chartStore.selectedChordId
    );
  }
</script>

<div class="mobile-bottom-dock">
  {#if audioSheetOpen}
    <div class="mobile-audio-drawer" role="region" aria-label="Playback options">
      <div class="drawer-row">
        <label for="m-groove-select" class="drawer-label">Groove</label>
        <select
          id="m-groove-select"
          class="drawer-select"
          value={audioStore.groove}
          onchange={(e) => audioStore.setGroove((e.currentTarget as HTMLSelectElement).value as GroovePreset)}
        >
          {#each GROOVE_OPTIONS as g (g.id)}
            <option value={g.id}>{g.label}</option>
          {/each}
        </select>
      </div>

      <div class="drawer-row">
        <label for="m-voice-select" class="drawer-label">Guitar Voice</label>
        <select
          id="m-voice-select"
          class="drawer-select"
          value={audioStore.voice}
          onchange={(e) => audioStore.setVoice((e.currentTarget as HTMLSelectElement).value as GuitarVoiceId)}
        >
          {#each VOICE_OPTIONS as v (v.id)}
            <option value={v.id}>{v.label}</option>
          {/each}
        </select>
      </div>

      <div class="drawer-row">
        <label for="m-compas-select" class="drawer-label">Meter</label>
        <select
          id="m-compas-select"
          class="drawer-select"
          value={audioStore.compasId}
          onchange={(e) => audioStore.setCompasId((e.currentTarget as HTMLSelectElement).value)}
        >
          {#each COMPAS_PRESETS as c (c.id)}
            <option value={c.id}>{c.name}</option>
          {/each}
        </select>
      </div>

      <div class="drawer-toggles">
        <button
          type="button"
          class={['drawer-toggle-pill', audioStore.loopEnabled && 'is-active']}
          aria-pressed={audioStore.loopEnabled}
          onclick={() => audioStore.toggleLoop()}
        >
          Loop: {audioStore.loopEnabled ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          class={['drawer-toggle-pill', audioStore.bassTrackEnabled && 'is-active']}
          aria-pressed={audioStore.bassTrackEnabled}
          onclick={() => audioStore.toggleBassTrack()}
        >
          Bass: {audioStore.bassTrackEnabled ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          class={['drawer-toggle-pill', audioStore.isMuted && 'is-active']}
          aria-pressed={audioStore.isMuted}
          onclick={() => audioStore.toggleMute()}
        >
          {audioStore.isMuted ? 'Muted' : 'Audio On'}
        </button>
      </div>
    </div>
  {/if}

  <div class="mini-transport" role="region" aria-label="Audio transport">
    <button
      type="button"
      class="play-pill"
      aria-label={audioStore.isPlaying ? 'Pause progression' : 'Play progression'}
      aria-pressed={audioStore.isPlaying}
      onclick={handlePlayToggle}
    >
      {#if audioStore.isPlaying}
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4" height="16" rx="1" />
          <rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
        <span>{i18nStore.t('pause')}</span>
      {:else}
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="6,4 20,12 6,20" />
        </svg>
        <span>{i18nStore.t('play')}</span>
      {/if}
    </button>

    <button
      type="button"
      class="transport-mid"
      aria-expanded={audioSheetOpen}
      aria-label="Toggle playback groove and voice options"
      onclick={() => (audioSheetOpen = !audioSheetOpen)}
    >
      <span class="transport-now">{activeChordLabel}</span>
      <span class="beat-dots" aria-hidden="true">
        {#each Array.from({ length: audioStore.activeCompas.beatsPerBar }, (_, i) => i + 1) as beat (beat)}
          <span
            class={[
              'beat-dot',
              audioStore.isPlaying && audioStore.activeBeat === beat && 'is-lit'
            ]}
          ></span>
        {/each}
        <span class="groove-hint">{audioSheetOpen ? '▾' : '▴'}</span>
      </span>
    </button>

    <div class="bpm-stepper" role="group" aria-label="Tempo BPM">
      <button
        type="button"
        class="bpm-step-btn"
        aria-label="Decrease BPM"
        onclick={() => chartStore.setBpm(chartStore.project.meta.bpm - 4)}
      >
        −
      </button>
      <span class="bpm-val tabular-nums">{chartStore.project.meta.bpm}</span>
      <button
        type="button"
        class="bpm-step-btn"
        aria-label="Increase BPM"
        onclick={() => chartStore.setBpm(chartStore.project.meta.bpm + 4)}
      >
        +
      </button>
    </div>
  </div>

  <nav class="mobile-tabbar" aria-label="Mobile sections">
    <button
      type="button"
      class="tabbar-btn"
      aria-current={uiStore.activeMobileTab === 'chart' ? 'page' : undefined}
      onclick={() => uiStore.selectMobileTab('chart')}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="3" width="8" height="8" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
        <rect x="13" y="13" width="8" height="8" rx="2" />
      </svg>
      <span>Chart</span>
    </button>

    <button
      type="button"
      class="tabbar-btn"
      aria-current={uiStore.activeMobileTab === 'theory' ? 'page' : undefined}
      onclick={() => uiStore.selectMobileTab('theory')}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
      <span>{i18nStore.t('harmony')}</span>
    </button>

    <button
      type="button"
      class="tabbar-btn"
      aria-current={uiStore.activeMobileTab === 'paste' ? 'page' : undefined}
      onclick={() => uiStore.selectMobileTab('paste')}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" />
      </svg>
      <span>{i18nStore.t('parser')}</span>
    </button>

    <button
      type="button"
      class="tabbar-btn"
      aria-current={uiStore.activeMobileTab === 'tuner' ? 'page' : undefined}
      onclick={() => uiStore.selectMobileTab('tuner')}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="22" />
      </svg>
      <span>{i18nStore.t('tuner')}</span>
    </button>
  </nav>
</div>

<style>
  .mobile-bottom-dock {
    background-color: var(--surface-panel);
    border-block-start: 1px solid var(--border-subtle);
    padding-block-end: env(safe-area-inset-bottom, 0px);
  }

  .mobile-audio-drawer {
    padding: 10px 12px;
    border-block-end: 1px solid var(--border-subtle);
    background-color: var(--surface-elevated);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .drawer-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .drawer-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .drawer-select {
    inline-size: 56%;
    min-block-size: 34px;
    padding-inline: 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: 16px;
  }

  .drawer-toggles {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .drawer-toggle-pill {
    flex: 1;
    min-block-size: 32px;
    padding-inline: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: 0.75rem;
    font-weight: 600;
  }

  .drawer-toggle-pill.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  .mini-transport {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border-block-end: 1px solid var(--border-subtle);
  }

  .play-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 36px;
    padding-inline: 14px;
    border: 0;
    border-radius: var(--radius-pill);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: 0.8125rem;
    font-weight: 700;
    flex-shrink: 0;
  }

  .transport-mid {
    min-inline-size: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    border: 0;
    background: transparent;
    padding: 2px 4px;
    text-align: left;
  }

  .transport-now {
    inline-size: 100%;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .beat-dots {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .beat-dot {
    inline-size: 7px;
    block-size: 7px;
    border-radius: 50%;
    background-color: var(--border-strong);
  }

  .beat-dot.is-lit {
    background-color: var(--color-playhead);
    transform: scale(1.3);
  }

  .groove-hint {
    font-size: 0.6875rem;
    color: var(--text-muted);
    margin-inline-start: 2px;
  }

  .bpm-stepper {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px 4px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    flex-shrink: 0;
  }

  .bpm-step-btn {
    inline-size: 28px;
    block-size: 28px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.95rem;
    font-weight: 700;
  }

  .bpm-val {
    min-inline-size: 2.3em;
    text-align: center;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .mobile-tabbar {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    padding: 4px 6px 6px;
  }

  .tabbar-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-block-size: 46px;
    border: 0;
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--text-muted);
    font-size: 0.6875rem;
    font-weight: 600;
  }

  .tabbar-btn[aria-current='page'] {
    color: var(--color-accent);
  }
</style>

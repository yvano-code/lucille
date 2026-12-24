<script lang="ts">
  import {
    GUITAR_VOICE_PROFILES,
    type GuitarVoiceId,
    type MetronomeSoundId,
    type MetronomeSubdivision
  } from '../../engine/audioSynth';
  import { getTuningPreset, TUNING_PRESETS } from '../../engine/chordDb';
  import { COMPAS_PRESETS } from '../../engine/compasEngine';
  import {
    FINGERSTYLE_PATTERN_OPTIONS,
    type FingerstylePatternId
  } from '../../engine/fingerstyleEngine';
  import {
    i18nStore,
    LOCALE_OPTIONS,
    type AppLocale,
    type NotationSystem
  } from '../../i18n/i18nStore.svelte';
  import { audioStore, type GroovePreset } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { onboardingStore } from '../../stores/onboardingStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ThemePreference, TuningPresetId } from '../../types/schema';

  const GROOVE_OPTIONS: { id: GroovePreset; label: string }[] = [
    { id: 'song_feel', label: 'Song Feel' },
    { id: 'plain', label: 'Plain' },
    { id: 'jazz_swing', label: 'Jazz Swing' },
    { id: 'bossa_nova', label: 'Bossa Nova' },
    { id: 'straight_comp', label: 'Straight' },
    { id: 'arpeggio', label: 'Arpeggio' },
    { id: 'euclidean', label: 'Euclidean' }
  ];

  const THEMES: { id: ThemePreference; label: string }[] = [
    { id: 'lucille', label: 'Lucille' },
    { id: 'warm-paper', label: 'Warm Paper' },
    { id: 'acoustic-daylight', label: 'Daylight' },
    { id: 'studio-dark', label: 'Studio Dark' },
    { id: 'sunburst-vintage', label: 'Sunburst' }
  ];

  const VOICE_OPTIONS = Object.values(GUITAR_VOICE_PROFILES);

  let audioSheetOpen = $state(false);
  let settingsDialogEl: HTMLDialogElement | undefined = $state();
  let pressedOutside = false;

  const activeTuning = $derived(getTuningPreset(chartStore.project.settings.tuningPreset));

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

  function openSettingsSheet() {
    audioSheetOpen = false;
    settingsDialogEl?.showModal();
  }

  function closeSettingsSheet() {
    settingsDialogEl?.close();
  }

  function isOutsideDialog(e: PointerEvent, dialog: HTMLDialogElement): boolean {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  function handleDialogPointerDown(e: PointerEvent) {
    if (!settingsDialogEl) return;
    pressedOutside = isOutsideDialog(e, settingsDialogEl);
  }

  function handleDialogPointerUp(e: PointerEvent) {
    if (!settingsDialogEl) return;
    if (pressedOutside && isOutsideDialog(e, settingsDialogEl)) {
      closeSettingsSheet();
    }
    pressedOutside = false;
  }
</script>

<div class="mobile-bottom-dock">
  {#if audioSheetOpen && uiStore.activeMobileTab !== 'tuner'}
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
        <label for="m-fstyle-select" class="drawer-label">Fingerstyle</label>
        <select
          id="m-fstyle-select"
          class="drawer-select"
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

      <div class="drawer-row">
        <label for="m-vol-slider" class="drawer-label tabular-nums">
          Guitar Vol ({Math.round(audioStore.volume * 100)}%)
        </label>
        <input
          id="m-vol-slider"
          type="range"
          min="0"
          max="100"
          class="drawer-range"
          value={Math.round(audioStore.volume * 100)}
          oninput={(e) =>
            audioStore.setVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
        />
      </div>

      <div class="drawer-row">
        <label for="m-warmth-slider" class="drawer-label tabular-nums">
          Room Warmth ({Math.round(audioStore.warmth * 100)}%)
        </label>
        <input
          id="m-warmth-slider"
          type="range"
          min="0"
          max="100"
          class="drawer-range"
          value={Math.round(audioStore.warmth * 100)}
          oninput={(e) =>
            audioStore.setWarmth(Number((e.currentTarget as HTMLInputElement).value) / 100)}
        />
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

      <div class="drawer-divider">Metronome</div>

      <div class="drawer-toggles">
        <button
          type="button"
          class={['drawer-toggle-pill', audioStore.metroIsRunning && 'is-active']}
          aria-pressed={audioStore.metroIsRunning}
          onclick={() => audioStore.toggleMetronome(() => chartStore.project.meta.bpm)}
        >
          ♩ {audioStore.metroIsRunning ? 'Metro On' : 'Metro Off'}
        </button>
        <button
          type="button"
          class="drawer-toggle-pill"
          onclick={() => audioStore.recordTapTempo((next) => chartStore.setBpm(next))}
        >
          Tap Tempo
        </button>
        <button
          type="button"
          class={['drawer-toggle-pill', audioStore.metroAccent && 'is-active']}
          aria-pressed={audioStore.metroAccent}
          onclick={() => audioStore.toggleMetroAccent()}
        >
          Accent 1
        </button>
        <button
          type="button"
          class={['drawer-toggle-pill', audioStore.metroSyncWithSong && 'is-active']}
          aria-pressed={audioStore.metroSyncWithSong}
          onclick={() => audioStore.toggleMetroSyncWithSong()}
        >
          Sync Song
        </button>
      </div>

      <div class="drawer-row">
        <label for="m-metro-sound" class="drawer-label">Click Sound</label>
        <select
          id="m-metro-sound"
          class="drawer-select"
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

      <div class="drawer-row">
        <label for="m-metro-subdiv" class="drawer-label">Subdivision</label>
        <select
          id="m-metro-subdiv"
          class="drawer-select"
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

      <div class="drawer-row">
        <label for="m-metro-vol" class="drawer-label tabular-nums">
          Metro Vol ({Math.round(audioStore.metroVolume * 100)}%)
        </label>
        <input
          id="m-metro-vol"
          type="range"
          min="0"
          max="100"
          class="drawer-range"
          value={Math.round(audioStore.metroVolume * 100)}
          oninput={(e) =>
            audioStore.setMetroVolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
        />
      </div>

      <div class="drawer-toggles">
        <button
          type="button"
          class={['drawer-toggle-pill', uiStore.fingerstyleEnabled && 'is-active']}
          aria-pressed={uiStore.fingerstyleEnabled}
          onclick={() => uiStore.toggleFingerstyle()}
        >
          Melody: {uiStore.fingerstyleEnabled ? 'On' : 'Off'}
        </button>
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

  <div class="mini-transport" role="region" aria-label="Audio transport and quick tools">
    {#if uiStore.activeMobileTab === 'tuner'}
      {#if audioStore.isPlaying}
        <button
          type="button"
          class="play-pill"
          aria-label="Pause progression"
          onclick={handlePlayToggle}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
          <span>{i18nStore.t('pause')}</span>
        </button>
      {/if}

      <button
        type="button"
        class="tuner-tuning-pill"
        onclick={openSettingsSheet}
      >
        <span class="tuner-tuning-label">Tuning: {activeTuning.shortLabel}</span>
        <span class="tuner-tuning-sub">Tap to change or switch theme</span>
      </button>
    {:else}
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
          <span class="play-label">{i18nStore.t('pause')}</span>
        {:else}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6,4 20,12 6,20" />
          </svg>
          <span class="play-label">{i18nStore.t('play')}</span>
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
                ((audioStore.isPlaying && audioStore.activeBeat === beat) ||
                  (audioStore.metroIsRunning && audioStore.metroBeat === beat)) &&
                  'is-lit'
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
    {/if}

    <div class="thumb-quick-actions">
      <button
        type="button"
        class={['dock-icon-btn', audioStore.metroIsRunning && 'is-active']}
        aria-label={audioStore.metroIsRunning ? 'Stop metronome' : 'Start metronome'}
        aria-pressed={audioStore.metroIsRunning}
        onclick={() => audioStore.toggleMetronome(() => chartStore.project.meta.bpm)}
      >
        <span class="metro-glyph" aria-hidden="true">♩</span>
      </button>

      <button
        type="button"
        class={['dock-icon-btn', uiStore.searchOpen && 'is-active']}
        aria-label="Search chords, songs, and scales"
        aria-expanded={uiStore.searchOpen}
        onclick={() => uiStore.toggleSearch()}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>

      <button
        type="button"
        class="dock-icon-btn"
        aria-label="Chart, tuning, and theme settings"
        onclick={openSettingsSheet}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" />
        </svg>
      </button>
    </div>
  </div>

  <nav class="mobile-tabbar" aria-label="Mobile sections">
    <button
      type="button"
      class="tabbar-btn"
      aria-current={uiStore.activeMobileTab === 'projects' ? 'page' : undefined}
      onclick={() => uiStore.selectMobileTab('projects')}
    >
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
      <span>Projects</span>
    </button>

    <button
      type="button"
      class="tabbar-btn"
      aria-current={uiStore.activeMobileTab === 'chart' ? 'page' : undefined}
      onclick={() => uiStore.selectMobileTab('chart')}
    >
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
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
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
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
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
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
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="22" />
      </svg>
      <span>{i18nStore.t('tuner')}</span>
    </button>
  </nav>
</div>

<dialog
  bind:this={settingsDialogEl}
  class="mobile-sheet"
  aria-labelledby="mobile-settings-title"
  onpointerdown={handleDialogPointerDown}
  onpointerup={handleDialogPointerUp}
>
  <div class="sheet-inner">
    <div class="sheet-handle" aria-hidden="true"></div>
    <div class="sheet-head">
      <h1 id="mobile-settings-title" class="sheet-title">Chart &amp; Appearance</h1>
      <button type="button" class="sheet-close-btn" onclick={closeSettingsSheet}>Done</button>
    </div>

    <div class="sheet-actions-grid">
      <button
        type="button"
        class="sheet-action-tile"
        onclick={() => {
          closeSettingsSheet();
          uiStore.openNewProjectModal();
        }}
      >
        <span class="tile-main">+ New Chart</span>
        <span class="tile-sub">Blank / Preset</span>
      </button>

      <button
        type="button"
        class="sheet-action-tile"
        onclick={() => {
          closeSettingsSheet();
          uiStore.openEditProjectModal();
        }}
      >
        <span class="tile-main">Project Info</span>
        <span class="tile-sub">Title · Key · Tags</span>
      </button>

      <button
        type="button"
        class="sheet-action-tile"
        onclick={() => {
          closeSettingsSheet();
          uiStore.selectMobileTab(uiStore.activeMobileTab === 'projects' ? 'chart' : 'projects');
        }}
      >
        <span class="tile-main">{uiStore.activeMobileTab === 'projects' ? 'Back to Chart' : 'All Projects'}</span>
        <span class="tile-sub">Library &amp; Folders</span>
      </button>

      <button
        type="button"
        class="sheet-action-tile"
        onclick={() => {
          closeSettingsSheet();
          uiStore.openImportExport();
        }}
      >
        <span class="tile-main">Export / Print</span>
        <span class="tile-sub">JSON · PNG · PDF</span>
      </button>
    </div>

    <div class="sheet-section">
      <div class="sheet-label">Alternate Tuning</div>
      <div class="sheet-chips">
        {#each TUNING_PRESETS as preset (preset.id)}
          <button
            type="button"
            class={['sheet-chip', chartStore.project.settings.tuningPreset === preset.id && 'is-active']}
            onclick={() => chartStore.setTuningPreset(preset.id as TuningPresetId)}
          >
            {preset.label}
          </button>
        {/each}
        <button
          type="button"
          class="sheet-chip"
          onclick={() => {
            closeSettingsSheet();
            chartStore.openTuningModal();
          }}
        >
          Custom…
        </button>
      </div>
    </div>

    <div class="sheet-section">
      <div class="sheet-label-row">
        <span class="sheet-label">Theme</span>
        <button
          type="button"
          class={['sheet-chip', uiStore.glassEnabled && 'is-active']}
          aria-pressed={uiStore.glassEnabled}
          onclick={() => uiStore.toggleGlass()}
        >
          Glass: {uiStore.glassEnabled ? 'On' : 'Off'}
        </button>
      </div>
      <div class="sheet-chips">
        {#each THEMES as t (t.id)}
          <button
            type="button"
            class={['sheet-chip', uiStore.theme === t.id && 'is-active']}
            onclick={() => uiStore.setTheme(t.id)}
          >
            {t.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="sheet-dual-selects">
      <div class="sheet-field">
        <label for="mobile-locale-select" class="sheet-label">Language</label>
        <select
          id="mobile-locale-select"
          class="sheet-select"
          value={i18nStore.locale}
          onchange={(e) => i18nStore.setLocale((e.currentTarget as HTMLSelectElement).value as AppLocale)}
        >
          {#each LOCALE_OPTIONS as loc (loc.id)}
            <option value={loc.id}>{loc.label}</option>
          {/each}
        </select>
      </div>

      <div class="sheet-field">
        <label for="mobile-notation-select" class="sheet-label">Notes</label>
        <select
          id="mobile-notation-select"
          class="sheet-select"
          value={i18nStore.notationSystem}
          onchange={(e) =>
            i18nStore.setNotationSystem((e.currentTarget as HTMLSelectElement).value as NotationSystem)
          }
        >
          <option value="anglo">C D E (Anglo)</option>
          <option value="solfege">Do Ré Mi</option>
          <option value="german">C D H (German)</option>
        </select>
      </div>
    </div>

    <div class="sheet-footer-row">
      <button
        type="button"
        class="sheet-footer-btn"
        onclick={() => {
          closeSettingsSheet();
          uiStore.toggleFocusMode();
        }}
      >
        Stage Focus Mode
      </button>
      <button
        type="button"
        class="sheet-footer-btn"
        onclick={() => {
          closeSettingsSheet();
          onboardingStore.restartTour();
        }}
      >
        Beginner Tour
      </button>
    </div>
  </div>
</dialog>

<style>
  .mobile-bottom-dock {
    background-color: var(--surface-panel);
    border-block-start: 1px solid var(--border-subtle);
    padding-block-end: env(safe-area-inset-bottom, 0px);
    padding-inline-start: env(safe-area-inset-left, 0px);
    padding-inline-end: env(safe-area-inset-right, 0px);
  }

  .mobile-audio-drawer {
    padding: 10px 12px;
    border-block-end: 1px solid var(--border-subtle);
    background-color: var(--surface-elevated);
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-block-size: min(58dvh, 420px);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .drawer-divider {
    padding-block-start: 4px;
    border-block-start: 1px solid var(--border-subtle);
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
  }

  .drawer-range {
    inline-size: 56%;
    accent-color: var(--color-accent);
  }

  .metro-glyph {
    font-size: 16px;
    line-height: 1;
    font-weight: 700;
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
    min-block-size: 38px;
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
    min-block-size: 38px;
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
    gap: 6px;
    padding: 6px 10px;
    border-block-end: 1px solid var(--border-subtle);
  }

  .play-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-block-size: 38px;
    min-inline-size: 38px;
    padding-inline: 12px;
    border: 0;
    border-radius: var(--radius-pill);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: 0.8125rem;
    font-weight: 700;
    flex-shrink: 0;
  }

  .tuner-tuning-pill {
    flex: 1;
    min-inline-size: 0;
    min-block-size: 38px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    padding: 2px 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    text-align: left;
  }

  .tuner-tuning-label {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    inline-size: 100%;
  }

  .tuner-tuning-sub {
    font-size: 0.625rem;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    inline-size: 100%;
  }

  .transport-mid {
    min-inline-size: 0;
    flex: 1;
    min-block-size: 38px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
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
    gap: 4px;
  }

  .beat-dot {
    inline-size: 6px;
    block-size: 6px;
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
    gap: 1px;
    padding: 2px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    flex-shrink: 0;
  }

  .bpm-step-btn {
    inline-size: 30px;
    block-size: 34px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.95rem;
    font-weight: 700;
  }

  .bpm-val {
    min-inline-size: 2.1em;
    text-align: center;
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .thumb-quick-actions {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
  }

  .dock-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 38px;
    block-size: 38px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    color: var(--text-primary);
  }

  .dock-icon-btn.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  @media (max-width: 374px) {
    .play-label {
      display: none;
    }

    .play-pill {
      padding-inline: 10px;
    }
  }

  .mobile-tabbar {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    padding: 4px 4px 5px;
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
    background-color: var(--surface-active);
  }

  dialog.mobile-sheet {
    margin: auto 0 0 0;
    inset-inline: 0;
    inline-size: 100%;
    max-inline-size: 100%;
    max-block-size: 86dvh;
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 0;
    border-top: 1px solid var(--border-strong);
    border-top-left-radius: 22px;
    border-top-right-radius: 22px;
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    padding: 0;
    box-shadow: 0 -18px 48px rgba(0, 0, 0, 0.55);
  }

  dialog.mobile-sheet:modal {
    overscroll-behavior: contain;
  }

  dialog.mobile-sheet::backdrop {
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    overflow: hidden;
    overscroll-behavior: contain;
  }

  .sheet-inner {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 10px 16px calc(20px + env(safe-area-inset-bottom, 0px));
  }

  .sheet-handle {
    inline-size: 38px;
    block-size: 4px;
    border-radius: var(--radius-pill);
    background-color: var(--border-strong);
    margin: 0 auto;
  }

  .sheet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .sheet-title {
    font-size: 1rem;
    font-weight: 700;
  }

  .sheet-close-btn {
    min-block-size: 38px;
    padding-inline: 16px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    color: var(--text-primary);
    font-size: 0.8125rem;
    font-weight: 600;
  }

  .sheet-actions-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .sheet-action-tile {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-block-size: 52px;
    padding: 10px 12px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    text-align: left;
  }

  .tile-main {
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--text-primary);
  }

  .tile-sub {
    font-size: 0.6875rem;
    color: var(--text-muted);
  }

  .sheet-section {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .sheet-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .sheet-label {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--text-secondary);
  }

  .sheet-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .sheet-chip {
    min-block-size: 36px;
    padding: 0 12px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    color: var(--text-secondary);
    font-size: 0.75rem;
    font-weight: 600;
  }

  .sheet-chip.is-active {
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    border-color: transparent;
  }

  .sheet-dual-selects {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .sheet-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .sheet-select {
    inline-size: 100%;
    min-block-size: 42px;
    padding-inline: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: 16px;
  }

  .sheet-footer-row {
    display: flex;
    gap: 8px;
  }

  .sheet-footer-btn {
    flex: 1;
    min-block-size: 42px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-panel);
    color: var(--text-secondary);
    font-size: 0.8125rem;
    font-weight: 600;
  }
</style>

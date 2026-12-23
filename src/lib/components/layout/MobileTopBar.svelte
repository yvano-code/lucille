<script lang="ts">
  import { getTuningPreset, TUNING_PRESETS } from '../../engine/chordDb';
  import {
    i18nStore,
    LOCALE_OPTIONS,
    type AppLocale,
    type NotationSystem
  } from '../../i18n/i18nStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { onboardingStore } from '../../stores/onboardingStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ThemePreference, TuningPresetId } from '../../types/schema';

  const THEMES: { id: ThemePreference; label: string }[] = [
    { id: 'lucille', label: 'Lucille' },
    { id: 'warm-paper', label: 'Warm Paper' },
    { id: 'acoustic-daylight', label: 'Daylight' },
    { id: 'studio-dark', label: 'Studio Dark' },
    { id: 'sunburst-vintage', label: 'Sunburst' }
  ];

  const activeTuning = $derived(getTuningPreset(chartStore.project.settings.tuningPreset));
  let settingsDialogEl: HTMLDialogElement | undefined = $state();
  let pressedOutside = false;

  function openSettingsSheet() {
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

<div class="mobile-topbar">
  <button
    type="button"
    class="song-pill"
    aria-label="Open charts library"
    aria-expanded={uiStore.sidebarOpen}
    onclick={() => uiStore.toggleSidebar()}
  >
    <span class="song-dot" aria-hidden="true"></span>
    <span class="song-pill-text">
      <span class="song-pill-title">{chartStore.project.meta.title}</span>
      <span class="song-pill-meta">
        Key {chartStore.project.meta.key} · {activeTuning.shortLabel} · {chartStore.project.meta.bpm} BPM
      </span>
    </span>
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  </button>

  <div class="mobile-header-actions">
    <button
      type="button"
      class={['mobile-icon-btn', uiStore.searchOpen && 'is-active']}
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
      class="mobile-icon-btn"
      aria-label="Project, tuning, and theme settings"
      onclick={openSettingsSheet}
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" />
      </svg>
    </button>
  </div>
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
          uiStore.setWorkspaceSurface(uiStore.workspaceSurface === 'library' ? 'editor' : 'library');
        }}
      >
        <span class="tile-main">{uiStore.workspaceSurface === 'library' ? 'Back to Chart' : 'All Projects'}</span>
        <span class="tile-sub">Library Browser</span>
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
  .mobile-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: max(8px, env(safe-area-inset-top, 0px)) 12px 8px;
    border-block-end: 1px solid var(--border-subtle);
    background-color: var(--surface-panel);
  }

  .song-pill {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    min-inline-size: 0;
    min-block-size: 40px;
    padding: 4px 12px 4px 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    text-align: left;
  }

  .song-dot {
    inline-size: 8px;
    block-size: 8px;
    border-radius: 50%;
    background-color: var(--color-accent);
    flex-shrink: 0;
  }

  .song-pill-text {
    min-inline-size: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .song-pill-title {
    font-size: 0.875rem;
    font-weight: 700;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.15;
  }

  .song-pill-meta {
    font-size: 0.6875rem;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mobile-header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .mobile-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 40px;
    block-size: 40px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    color: var(--text-primary);
  }

  .mobile-icon-btn.is-active {
    border-color: var(--border-strong);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  dialog.mobile-sheet {
    margin: auto 0 0 0;
    inset-inline: 0;
    inline-size: 100%;
    max-inline-size: 100%;
    max-block-size: 86dvh;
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
    min-block-size: 34px;
    padding-inline: 14px;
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
    min-block-size: 32px;
    padding: 0 11px;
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
    min-block-size: 38px;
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
    min-block-size: 38px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-panel);
    color: var(--text-secondary);
    font-size: 0.8125rem;
    font-weight: 600;
  }
</style>

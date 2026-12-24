<script lang="ts">
  import { getTuningPreset } from '../../engine/chordDb';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';

  const activeTuning = $derived(getTuningPreset(chartStore.project.settings.tuningPreset));
</script>

<div class="mobile-topbar">
  <button
    type="button"
    class="context-strip"
    aria-label="View projects library"
    onclick={() => uiStore.selectMobileTab('projects')}
  >
    <span class="song-dot" aria-hidden="true"></span>
    <span class="song-title">{chartStore.project.meta.title}</span>
    <span class="song-meta">
      {chartStore.project.meta.key} · {activeTuning.shortLabel}
    </span>
  </button>
</div>

<style>
  .mobile-topbar {
    padding:
      max(6px, env(safe-area-inset-top, 0px))
      max(12px, env(safe-area-inset-right, 0px))
      6px
      max(12px, env(safe-area-inset-left, 0px));
    border-block-end: 1px solid var(--border-subtle);
    background-color: var(--surface-panel);
  }

  .context-strip {
    display: flex;
    align-items: center;
    gap: 8px;
    inline-size: 100%;
    min-block-size: 30px;
    padding: 2px 4px;
    border: 0;
    background: transparent;
    text-align: left;
  }

  .song-dot {
    inline-size: 7px;
    block-size: 7px;
    border-radius: 50%;
    background-color: var(--color-accent);
    flex-shrink: 0;
  }

  .song-title {
    flex: 1;
    min-inline-size: 0;
    font-size: 0.8125rem;
    font-weight: 700;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .song-meta {
    flex-shrink: 0;
    font-size: 0.6875rem;
    font-weight: 600;
    color: var(--text-muted);
    white-space: nowrap;
  }
</style>

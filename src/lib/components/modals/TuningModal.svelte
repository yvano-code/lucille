<script lang="ts">
  import { TUNING_PRESETS } from '../../engine/chordDb';
  import type { TuningTransformMode } from '../../engine/voicingEngine';
  import { chartStore } from '../../stores/chartStore.svelte';
  import type { TuningPresetId, VoiceLeadingMode } from '../../types/schema';

  let dialogEl: HTMLDialogElement | undefined = $state();

  const POSITION_MODES: { id: VoiceLeadingMode; label: string; hint: string }[] = [
    { id: 'auto', label: 'Auto Voice-Lead', hint: 'Minimizes fret movement & preserves common tones' },
    { id: 'open', label: 'Open / Low', hint: 'Prefers open strings & frets 1–3' },
    { id: 'mid', label: 'Mid Neck (3–7)', hint: 'Centers shapes around frets 3–7' },
    { id: 'upper', label: 'Upper Neck (7–12)', hint: 'Centers shapes around frets 7–12' }
  ];

  $effect(() => {
    if (!dialogEl) return;
    if (chartStore.tuningModalOpen && !dialogEl.open) {
      dialogEl.showModal();
    } else if (!chartStore.tuningModalOpen && dialogEl.open) {
      dialogEl.close();
    }
  });

  function handleClose() {
    chartStore.closeTuningModal();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === dialogEl) {
      handleClose();
    }
  }

  function selectPreset(id: TuningPresetId) {
    chartStore.setTuningPreset(id, chartStore.tuningMode);
  }

  function selectTransformMode(mode: TuningTransformMode) {
    chartStore.setTuningMode(mode);
  }
</script>

<dialog
  bind:this={dialogEl}
  class="tuning-dialog"
  aria-labelledby="tuning-dialog-title"
  onclose={handleClose}
  onclick={handleBackdropClick}
>
  <div class="dialog-panel">
    <header class="dialog-header">
      <div>
        <h2 id="tuning-dialog-title" class="dialog-title">Tuning &amp; Voice-Leading</h2>
        <p class="dialog-subtitle">
          Active strings: <span class="mono">{chartStore.project.settings.tuning.join(' – ')}</span>
        </p>
      </div>
      <button type="button" class="close-btn" aria-label="Close tuning modal" onclick={handleClose}>
        ×
      </button>
    </header>

    <section class="dialog-section">
      <h3 class="section-label">Tuning Transform Mode</h3>
      <div class="mode-grid">
        <button
          type="button"
          class={['mode-card', chartStore.tuningMode === 'shape_shift' && 'is-active']}
          onclick={() => selectTransformMode('shape_shift')}
        >
          <strong>Shape Transposition</strong>
          <span>Keeps chord names and solves playable shapes for the new tuning.</span>
        </button>

        <button
          type="button"
          class={['mode-card', chartStore.tuningMode === 'keep_shapes' && 'is-active']}
          onclick={() => selectTransformMode('keep_shapes')}
        >
          <strong>Keep Shapes (Re-label)</strong>
          <span>Keeps physical fret shapes and updates chord symbols (capo / Eb feel).</span>
        </button>
      </div>
    </section>

    <section class="dialog-section">
      <h3 class="section-label">Tuning Presets</h3>
      <div class="preset-grid">
        {#each TUNING_PRESETS as preset (preset.id)}
          <button
            type="button"
            class={[
              'preset-btn',
              chartStore.project.settings.tuningPreset === preset.id && 'is-active'
            ]}
            onclick={() => selectPreset(preset.id)}
          >
            <span class="preset-name">{preset.shortLabel}</span>
            <span class="preset-strings mono">{preset.strings.map((s) => s.replace(/\d+$/, '')).join(' ')}</span>
          </button>
        {/each}
      </div>
    </section>

    <section class="dialog-section">
      <h3 class="section-label">Neck Position &amp; Auto-Voice Leading</h3>
      <div class="mode-grid">
        {#each POSITION_MODES as mode (mode.id)}
          <button
            type="button"
            class={[
              'mode-card',
              chartStore.project.settings.voiceLeadingMode === mode.id && 'is-active'
            ]}
            onclick={() => chartStore.setVoiceLeadingMode(mode.id)}
          >
            <strong>{mode.label}</strong>
            <span>{mode.hint}</span>
          </button>
        {/each}
      </div>
    </section>
  </div>
</dialog>

<style>
  .tuning-dialog {
    inline-size: min(560px, calc(100dvw - 32px));
    padding: 0;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
  }

  .tuning-dialog::backdrop {
    background-color: rgba(0, 0, 0, 0.45);
  }

  .dialog-panel {
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .dialog-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .dialog-title {
    font-size: var(--text-title);
    font-weight: 700;
  }

  .dialog-subtitle {
    margin-block-start: 2px;
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .mono {
    font-family: var(--font-mono);
  }

  .close-btn {
    min-inline-size: 28px;
    min-block-size: 28px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background: transparent;
    font-size: 1.1rem;
    line-height: 1;
    color: var(--text-secondary);
  }

  .dialog-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .section-label {
    font-size: var(--text-micro);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .mode-grid,
  .preset-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: var(--space-2);
  }

  .mode-card,
  .preset-btn {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    text-align: start;
    font-size: var(--text-meta);
  }

  .mode-card span,
  .preset-strings {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .preset-name {
    font-weight: 700;
  }

  .mode-card.is-active,
  .preset-btn.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
  }
</style>

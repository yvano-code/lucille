<script lang="ts">
  import { Chord } from 'tonal';
  import { QUICK_CHORD_SUGGESTIONS } from '../../engine/chordDb';
  import { getVoicingsForTuning } from '../../engine/voicingEngine';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { chordPickerStore } from '../../stores/chordPickerStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import FretboardSvg from '../workspace/FretboardSvg.svelte';

  const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const QUALITIES: { id: string; label: string }[] = [
    { id: 'maj7', label: 'maj7' },
    { id: '7', label: '7' },
    { id: 'm7', label: 'm7' },
    { id: 'm7b5', label: 'm7b5' },
    { id: 'dim7', label: 'dim7' },
    { id: 'maj9', label: 'maj9' },
    { id: 'm9', label: 'm9' },
    { id: '9', label: '9' },
    { id: '13', label: '13' },
    { id: '7b9', label: '7b9' },
    { id: '7alt', label: '7alt' },
    { id: '7#11', label: '7#11' },
    { id: 'sus4', label: 'sus4' },
    { id: '6', label: '6' },
    { id: 'm6', label: 'm6' },
    { id: '', label: 'Maj' },
    { id: 'm', label: 'min' },
    { id: 'add9', label: 'add9' }
  ];

  let dialogEl: HTMLDivElement | undefined = $state();
  let inputEl: HTMLInputElement | undefined = $state();
  let draftSymbol = $state('');
  let selectedRoot = $state('C');
  let selectedQuality = $state('maj7');
  let clampedLeft = $state(24);
  let clampedTop = $state(80);

  const req = $derived(chordPickerStore.active);
  const diatonicChords = $derived(chartStore.getDiatonicChordsForCurrentKey());

  const parsedCurrentRoot = $derived.by(() => {
    const sym = req?.currentSymbol ?? 'C';
    const m = sym.match(/^([A-G][#b]?)/);
    return m ? m[1] : 'C';
  });

  const sameRootVariants = $derived.by(() => {
    const root = parsedCurrentRoot;
    const forms = ['', 'm', '7', 'maj7', 'm7', 'm9', 'maj9', '9', '13', 'm7b5', 'dim7', '6', 'm6', 'sus4', '7b9'];
    return forms.map((q) => `${root}${q}`);
  });

  const filteredSuggestions = $derived.by(() => {
    const q = draftSymbol.trim().toLowerCase();
    const all = Array.from(new Set([...QUICK_CHORD_SUGGESTIONS, ...sameRootVariants]));
    if (!q) return [];
    return all.filter((s) => s.toLowerCase().includes(q)).slice(0, 10);
  });

  const builderCandidate = $derived(`${selectedRoot}${selectedQuality}`);
  const previewSymbol = $derived((draftSymbol.trim() || builderCandidate).trim());
  const previewVoicing = $derived.by(() => {
    const list = getVoicingsForTuning(
      previewSymbol,
      chartStore.project.settings.tuning,
      chartStore.project.settings.tuningPreset
    );
    return list[0] ?? null;
  });
  const previewValid = $derived(!Chord.get(previewSymbol.split('/')[0]).empty || previewVoicing !== null);

  function clampPosition() {
    if (!dialogEl || typeof window === 'undefined' || !req) return;
    if (uiStore.isMobileViewport) return;
    const r = dialogEl.getBoundingClientRect();
    const pad = 12;
    const ax = req.anchorX ?? window.innerWidth / 2 - r.width / 2;
    const ay = (req.anchorY ?? window.innerHeight / 2 - r.height / 2) + 12;
    const maxLeft = Math.max(pad, window.innerWidth - r.width - pad);
    const maxTop = Math.max(pad, window.innerHeight - r.height - pad);
    clampedLeft = Math.min(Math.max(pad, ax - Math.min(120, r.width * 0.25)), maxLeft);
    clampedTop = Math.min(Math.max(pad, ay), maxTop);
  }

  $effect(() => {
    if (req) {
      draftSymbol = req.currentSymbol;
      const m = req.currentSymbol.match(/^([A-G][#b]?)(.*)$/);
      if (m) {
        selectedRoot = m[1];
        selectedQuality = m[2].split('/')[0];
      }
      queueMicrotask(() => {
        clampPosition();
        inputEl?.focus();
        inputEl?.select();
      });
    }
  });

  function applySymbol(sym: string) {
    const clean = sym.trim();
    if (!clean || !req) return;
    const fn = req.onSelect;
    chordPickerStore.close();
    fn(clean);
  }

  function auditionCandidate(sym: string) {
    const list = getVoicingsForTuning(
      sym,
      chartStore.project.settings.tuning,
      chartStore.project.settings.tuningPreset
    );
    if (list[0]) {
      audioStore.triggerPreviewChord(`picker-${sym}`, list[0], chartStore.project.settings.tuning);
    }
  }

  function handlePickRoot(root: string) {
    selectedRoot = root;
    const next = `${root}${selectedQuality}`;
    draftSymbol = next;
    auditionCandidate(next);
  }

  function handlePickQuality(q: string) {
    selectedQuality = q;
    const next = `${selectedRoot}${q}`;
    draftSymbol = next;
    auditionCandidate(next);
  }

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    applySymbol(previewSymbol);
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (!chordPickerStore.isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      chordPickerStore.close();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if req}
  <div
    class="picker-backdrop"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) chordPickerStore.close();
    }}
  >
    <div
      bind:this={dialogEl}
      class={['picker-dialog', uiStore.isMobileViewport && 'is-mobile']}
      role="dialog"
      tabindex="-1"
      aria-modal="true"
      aria-label={req.titleLabel ?? `Change chord ${req.currentSymbol}`}
      style={uiStore.isMobileViewport ? '' : `left: ${clampedLeft}px; top: ${clampedTop}px;`}
    >
      <header class="picker-head">
        <div class="picker-title-wrap">
          <span class="picker-title">{req.titleLabel ?? `Change Chord · ${req.currentSymbol}`}</span>
          <span class="picker-sub">Pick diatonic, variation, or custom chord</span>
        </div>
        <button
          type="button"
          class="picker-close"
          aria-label="Close chord picker"
          onclick={() => chordPickerStore.close()}
        >
          ×
        </button>
      </header>

      <form class="picker-input-row" onsubmit={handleSubmit}>
        <input
          bind:this={inputEl}
          type="text"
          class="picker-input"
          aria-label="Chord symbol"
          placeholder="Type chord (e.g. G13, F#m7b5, Bbmaj7)…"
          bind:value={draftSymbol}
        />
        <button
          type="button"
          class="picker-hear-btn"
          title={`Hear ${previewSymbol}`}
          disabled={!previewValid}
          onclick={() => auditionCandidate(previewSymbol)}
        >
          ▶
        </button>
        <button type="submit" class="picker-apply-btn" disabled={!previewSymbol}>
          Select
        </button>
      </form>

      {#if filteredSuggestions.length > 0 && draftSymbol.trim().toLowerCase() !== req.currentSymbol.toLowerCase()}
        <div class="picker-section">
          <div class="picker-label">Matches</div>
          <div class="picker-chips">
            {#each filteredSuggestions as sym (sym)}
              <button
                type="button"
                class={['picker-chip', req.currentSymbol === sym && 'is-current']}
                onclick={() => applySymbol(sym)}
              >
                {sym}
              </button>
            {/each}
          </div>
        </div>
      {/if}

      <div class="picker-section">
        <div class="picker-label">In-Key Chords ({chartStore.project.meta.key})</div>
        <div class="picker-chips">
          {#each diatonicChords as item (item.symbol + item.roman)}
            <button
              type="button"
              class={['picker-chip', req.currentSymbol === item.symbol && 'is-current']}
              onclick={() => applySymbol(item.symbol)}
            >
              <span>{item.symbol}</span>
              <span class="chip-roman">{item.roman}</span>
            </button>
          {/each}
        </div>
      </div>

      <div class="picker-section">
        <div class="picker-label">Variations on {parsedCurrentRoot}</div>
        <div class="picker-chips">
          {#each sameRootVariants as sym (sym)}
            <button
              type="button"
              class={['picker-chip', req.currentSymbol === sym && 'is-current']}
              onclick={() => applySymbol(sym)}
            >
              {sym}
            </button>
          {/each}
        </div>
      </div>

      <div class="picker-builder">
        <div class="builder-controls">
          <div class="picker-label">Build Any Chord (click to audition, Select to apply)</div>
          <div class="picker-chips roots-grid">
            {#each ROOTS as root (root)}
              <button
                type="button"
                class={['mini-chip', selectedRoot === root && 'is-selected']}
                onclick={() => handlePickRoot(root)}
              >
                {root}
              </button>
            {/each}
          </div>

          <div class="picker-chips">
            {#each QUALITIES as qual (qual.label)}
              <button
                type="button"
                class={['mini-chip', selectedQuality === qual.id && 'is-selected']}
                onclick={() => handlePickQuality(qual.id)}
              >
                {qual.label}
              </button>
            {/each}
          </div>
        </div>

        {#if previewVoicing}
          <div class="builder-preview">
            <div class="preview-sym">{previewSymbol}</div>
            <FretboardSvg
              symbol={previewSymbol}
              voicing={previewVoicing}
              tuning={chartStore.project.settings.tuning}
            />
            <button type="button" class="use-built-btn" onclick={() => applySymbol(previewSymbol)}>
              Use {previewSymbol}
            </button>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .picker-backdrop {
    position: fixed;
    inset: 0;
    z-index: 90;
    background-color: rgba(0, 0, 0, 0.36);
  }

  .picker-dialog {
    position: fixed;
    inline-size: min(500px, calc(100dvw - 24px));
    max-block-size: min(82dvh, 620px);
    overflow-y: auto;
    padding: 14px 16px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background-color: var(--surface-elevated);
    box-shadow: var(--shadow-lg);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .picker-dialog.is-mobile {
    inset-inline: 10px;
    inset-block-end: max(10px, env(safe-area-inset-bottom, 0px));
    inline-size: auto;
    max-block-size: 78dvh;
  }

  .picker-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .picker-title-wrap {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .picker-title {
    font-size: var(--text-section);
    font-weight: 700;
    color: var(--text-primary);
  }

  .picker-sub {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .picker-close {
    min-inline-size: 30px;
    min-block-size: 30px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: 16px;
    font-weight: 700;
  }

  .picker-input-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .picker-input {
    flex: 1;
    min-inline-size: 0;
    min-block-size: 36px;
    padding-inline: 10px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: 15px;
    font-weight: 600;
  }

  .picker-hear-btn {
    min-inline-size: 36px;
    min-block-size: 36px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-weight: 700;
  }

  .picker-apply-btn,
  .use-built-btn {
    min-block-size: 36px;
    padding-inline: 14px;
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .picker-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .picker-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .picker-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .picker-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-block-size: 30px;
    padding-inline: 9px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-meta);
    font-weight: 600;
  }

  .picker-chip:hover {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
  }

  .picker-chip.is-current {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  .chip-roman {
    font-size: 10px;
    color: var(--text-muted);
  }

  .picker-builder {
    display: grid;
    grid-template-columns: 1fr 122px;
    gap: 10px;
    padding-block-start: 8px;
    border-block-start: 1px solid var(--border-subtle);
    align-items: start;
  }

  .builder-controls {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .mini-chip {
    min-block-size: 26px;
    padding-inline: 7px;
    border: 1px solid var(--border-subtle);
    border-radius: 5px;
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: 11px;
    font-weight: 600;
  }

  .mini-chip.is-selected {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
  }

  .builder-preview {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 6px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
  }

  .preview-sym {
    font-size: var(--text-meta);
    font-weight: 700;
    color: var(--text-primary);
  }

  .use-built-btn {
    inline-size: 100%;
    min-block-size: 30px;
    font-size: var(--text-micro);
  }

  @media (max-width: 520px) {
    .picker-builder {
      grid-template-columns: 1fr;
    }

    .builder-preview {
      max-inline-size: 150px;
    }
  }
</style>

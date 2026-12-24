<script lang="ts">
  import { onDestroy } from 'svelte';
  import { analyzeRomanNumeral } from '../../engine/harmonyAnalyzer';
  import { formatChordSymbol } from '../../i18n/i18nStore.svelte';
  import { i18nStore } from '../../i18n/i18nStore.svelte';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { chordPickerStore } from '../../stores/chordPickerStore.svelte';
  import { theoryStore } from '../../stores/theoryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ChordCardItem } from '../../types/schema';
  import { openChordContextMenu } from '../../workspace/chordContextMenu';
  import FretboardSvg from './FretboardSvg.svelte';

  interface Props {
    chord: ChordCardItem;
    sectionId: string;
    tuning: string[];
    isDragSource?: boolean;
    isDragTarget?: boolean;
    onPointerDragStart?: (
      sectionId: string,
      chordId: string,
      symbol: string,
      clientX: number,
      clientY: number
    ) => void;
    onPointerDragMove?: (clientX: number, clientY: number) => void;
    onPointerDragEnd?: () => void;
  }

  let {
    chord,
    sectionId,
    tuning,
    isDragSource = false,
    isDragTarget = false,
    onPointerDragStart,
    onPointerDragMove,
    onPointerDragEnd
  }: Props = $props();

  const isSelected = $derived(chartStore.selectedChordId === chord.id);
  const isPlayingActive = $derived(audioStore.activeChordId === chord.id);
  const voicingCount = $derived(chord.voicings.length);
  const compactFretString = $derived(
    chord.voicing.frets
      .map((f) => {
        if (f < 0) return 'x';
        if (f === 0) return '0';
        const base = chord.voicing.baseFret > 1 ? chord.voicing.baseFret - 1 : 0;
        return String(f + base);
      })
      .join(' ')
  );

  const activeScaleHint = $derived.by(() => {
    if (!theoryStore.showOnCards) return null;
    return `${theoryStore.root} ${theoryStore.mappedScale.scale.name}`;
  });

  const displaySymbol = $derived(formatChordSymbol(chord.symbol, i18nStore.notationSystem));
  const computedRoman = $derived(
    chord.romanNumeral ??
      analyzeRomanNumeral(chord.symbol, chartStore.project.theoryContext.keyCenter).romanNumeral
  );

  let editingSymbol = $state(false);
  let symbolDraft = $state('');
  let symbolInputEl: HTMLInputElement | undefined = $state();

  let dragActive = false;
  let suppressNextClick = false;
  let longPressTimer: number | null = null;
  let pointerIdActive: number | null = null;
  let startX = 0;
  let startY = 0;

  function cleanupPointerDrag() {
    if (longPressTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(longPressTimer);
      longPressTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    }
    pointerIdActive = null;
  }

  onDestroy(() => {
    cleanupPointerDrag();
  });

  function beginDragSession(clientX: number, clientY: number) {
    if (dragActive) return;
    dragActive = true;
    suppressNextClick = true;
    onPointerDragStart?.(sectionId, chord.id, displaySymbol, clientX, clientY);
  }

  function handleWindowPointerMove(e: PointerEvent) {
    if (pointerIdActive !== null && e.pointerId !== pointerIdActive) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragActive) {
      if (longPressTimer !== null) {
        if (Math.hypot(dx, dy) > 10) {
          cleanupPointerDrag();
        }
        return;
      }
      if (Math.hypot(dx, dy) >= 7) {
        beginDragSession(e.clientX, e.clientY);
      } else {
        return;
      }
    }
    e.preventDefault();
    onPointerDragMove?.(e.clientX, e.clientY);
  }

  function handleWindowPointerUp(e: PointerEvent) {
    if (pointerIdActive !== null && e.pointerId !== pointerIdActive) return;
    const wasDragging = dragActive;
    dragActive = false;
    cleanupPointerDrag();
    if (wasDragging) {
      onPointerDragEnd?.();
      window.setTimeout(() => {
        suppressNextClick = false;
      }, 90);
    }
  }

  function handleCardPointerDown(e: PointerEvent) {
    if (editingSymbol) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const fromGrip = Boolean(target.closest('.card-drag-grip'));
    if (!fromGrip && target.closest('.voicing-switcher, .card-actions, .inline-symbol-form')) {
      return;
    }

    cleanupPointerDrag();
    pointerIdActive = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    dragActive = false;

    if (e.pointerType === 'touch' && !fromGrip) {
      longPressTimer = window.setTimeout(() => {
        longPressTimer = null;
        beginDragSession(startX, startY);
      }, 240);
    }

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);
  }

  function startEditSymbol() {
    symbolDraft = chord.symbol;
    editingSymbol = true;
    queueMicrotask(() => {
      symbolInputEl?.focus();
      symbolInputEl?.select();
    });
  }

  function commitEditSymbol() {
    if (!editingSymbol) return;
    const clean = symbolDraft.trim();
    editingSymbol = false;
    if (clean && clean !== chord.symbol) {
      chartStore.replaceChordSymbol(chord.id, clean);
    }
  }

  function handleContextMenu(e: MouseEvent) {
    chartStore.selectChord(chord.id);
    openChordContextMenu(e, chord, sectionId, tuning, {
      onStartEditSymbol: startEditSymbol
    });
  }

  function handleSelect(e?: MouseEvent) {
    if (editingSymbol || suppressNextClick) {
      e?.stopPropagation();
      return;
    }
    const target = e?.target as HTMLElement | undefined;
    if (target && target.closest('.voicing-switcher, .card-actions, .inline-symbol-form')) {
      return;
    }
    e?.stopPropagation();
    chartStore.selectChord(chord.id);
    if (audioStore.isPlaying) {
      audioStore.jumpToChord(chord.id, () => chartStore.allChords);
    } else {
      audioStore.triggerPreviewChord(chord.id, chord.voicing, tuning);
    }
  }

  function handleAudition(e: MouseEvent) {
    e.stopPropagation();
    chartStore.selectChord(chord.id);
    if (audioStore.isPlaying) {
      audioStore.jumpToChord(chord.id, () => chartStore.allChords);
    } else {
      audioStore.triggerPreviewChord(chord.id, chord.voicing, tuning);
    }
  }

  function handlePlayFromHere(e: MouseEvent) {
    e.stopPropagation();
    chartStore.selectChord(chord.id);
    audioStore.playFromChord(
      chord.id,
      () => chartStore.allChords,
      () => chartStore.project.meta.bpm,
      () => chartStore.project.settings.tuning
    );
  }

  function handlePrevVoicing(e: MouseEvent) {
    e.stopPropagation();
    chartStore.cycleVoicing(chord.id, -1);
  }

  function handleNextVoicing(e: MouseEvent) {
    e.stopPropagation();
    chartStore.cycleVoicing(chord.id, 1);
  }

  function handleTogglePin(e: MouseEvent) {
    e.stopPropagation();
    chartStore.togglePinVoicing(chord.id);
  }

  function handleDuplicate(e: MouseEvent) {
    e.stopPropagation();
    chartStore.duplicateChord(chord.id);
  }

  function handleRemove(e: MouseEvent) {
    e.stopPropagation();
    chartStore.removeChord(chord.id);
  }
</script>

<article
  class={[
    'chord-card',
    isSelected && 'is-selected',
    isPlayingActive && 'is-playing',
    isDragSource && 'is-drag-source',
    isDragTarget && 'is-drag-target',
    uiStore.cardDensity === 'compact' && 'is-compact'
  ]}
  data-chord-id={chord.id}
  data-section-id={sectionId}
  aria-label={`Chord ${chord.symbol}`}
  oncontextmenu={handleContextMenu}
  onpointerdown={handleCardPointerDown}
>
  <button
    type="button"
    class="card-backdrop-hit"
    tabindex="-1"
    aria-hidden="true"
    onclick={handleSelect}
  ></button>
  <header class="card-header">
    {#if editingSymbol}
      <form
        class="inline-symbol-form"
        onsubmit={(e) => {
          e.preventDefault();
          commitEditSymbol();
        }}
      >
        <input
          bind:this={symbolInputEl}
          type="text"
          class="inline-symbol-input"
          aria-label={`Edit chord symbol ${chord.symbol}`}
          bind:value={symbolDraft}
          onblur={commitEditSymbol}
          onkeydown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              editingSymbol = false;
            }
          }}
        />
      </form>
    {:else}
      <button
        type="button"
        class="chord-select-btn"
        title="Click to select a different chord, double-click to type, right-click for menu"
        onclick={(e) => {
          e.stopPropagation();
          chordPickerStore.openForChartChord(chord, e);
        }}
        ondblclick={(e) => {
          e.stopPropagation();
          startEditSymbol();
        }}
      >
        <span class="chord-symbol">{displaySymbol}</span>
        <span class="chord-caret" aria-hidden="true">▾</span>
        {#if uiStore.showRomanNumerals && computedRoman}
          <span class="roman-badge">{computedRoman}</span>
        {/if}
      </button>
    {/if}

    <div class="voicing-switcher" data-tour="voicing-switcher" role="group" aria-label={`Voicings for ${chord.symbol}`}>
      <button
        type="button"
        class="switcher-btn"
        aria-label={`Previous voicing for ${chord.symbol}`}
        disabled={voicingCount <= 1}
        onclick={handlePrevVoicing}
      >
        ‹
      </button>
      <span class="voicing-counter tabular-nums">
        {chord.voicingIndex + 1}/{Math.max(1, voicingCount)}
      </span>
      <button
        type="button"
        class="switcher-btn"
        aria-label={`Next voicing for ${chord.symbol}`}
        disabled={voicingCount <= 1}
        onclick={handleNextVoicing}
      >
        ›
      </button>
    </div>
  </header>

  <button
    type="button"
    class="diagram-region"
    aria-label={`Play and select ${chord.symbol}`}
    onclick={handleSelect}
  >
    <FretboardSvg symbol={chord.symbol} voicing={chord.voicing} {tuning} />
  </button>

  {#if chord.lyric}
    <p class="chord-lyric">{chord.lyric}</p>
  {/if}

  {#if activeScaleHint}
    <p class="scale-overlay-badge">{activeScaleHint}</p>
  {/if}

  <footer class="card-footer">
    <span class="fret-tab-summary tabular-nums">{compactFretString}</span>

    <div class="card-actions">
      <span
        class="card-drag-grip"
        title="Drag to reorder chord"
        aria-hidden="true"
      >
        ⋮⋮
      </span>
      <button
        type="button"
        class="card-action-btn"
        aria-label={`Audition ${chord.symbol}`}
        title={`Audition ${chord.symbol}`}
        onclick={handleAudition}
      >
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="6,4 20,12 6,20" />
        </svg>
      </button>

      <button
        type="button"
        class="card-action-btn"
        aria-label={`Play progression from ${chord.symbol}`}
        title={`Play from ${chord.symbol}`}
        onclick={handlePlayFromHere}
      >
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="3,5 12,12 3,19" />
          <polygon points="12,5 21,12 12,19" />
        </svg>
      </button>

      <button
        type="button"
        class={['card-action-btn', chord.pinnedVoicing && 'is-pinned']}
        aria-label={chord.pinnedVoicing ? `Unlock voicing for ${chord.symbol}` : `Lock voicing for ${chord.symbol}`}
        aria-pressed={chord.pinnedVoicing}
        onclick={handleTogglePin}
      >
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          {#if chord.pinnedVoicing}
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          {:else}
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 9.9-1" />
          {/if}
        </svg>
      </button>

      <button
        type="button"
        class="card-action-btn card-hover-only"
        aria-label={`Duplicate ${chord.symbol}`}
        onclick={handleDuplicate}
      >
        +
      </button>

      <button
        type="button"
        class="card-action-btn card-hover-only"
        aria-label={`Remove ${chord.symbol}`}
        onclick={handleRemove}
      >
        ×
      </button>
    </div>
  </footer>
</article>

<style>
  .chord-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    cursor: grab;
    transition: border-color 120ms ease, background-color 120ms ease, transform 120ms ease, opacity 120ms ease;
    break-inside: avoid;
    user-select: none;
    -webkit-user-select: none;
  }

  .chord-card.is-drag-source {
    opacity: 0.38;
    transform: scale(0.97);
    cursor: grabbing;
  }

  .card-backdrop-hit {
    position: absolute;
    inset: 0;
    z-index: 0;
    border: 0;
    border-radius: inherit;
    background: transparent;
  }

  .card-header,
  .diagram-region,
  .chord-lyric,
  .scale-overlay-badge,
  .card-footer {
    position: relative;
    z-index: 1;
  }

  .chord-card.is-compact {
    padding: var(--space-3);
    gap: var(--space-1);
  }

  .chord-card:hover {
    border-color: var(--border-strong);
  }

  .chord-card.is-selected {
    border-color: var(--color-accent);
  }

  .chord-card.is-playing {
    border-color: var(--color-playhead);
    background-color: var(--surface-active);
  }

  .chord-card.is-drag-target {
    border-style: dashed;
    border-color: var(--color-accent);
    box-shadow: 0 0 0 2px var(--color-accent);
  }

  .card-drag-grip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 20px;
    min-block-size: 24px;
    color: var(--text-muted);
    font-size: 0.85rem;
    letter-spacing: -1px;
    cursor: grab;
    touch-action: none;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .chord-select-btn {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    padding: 2px 6px;
    margin-inline-start: -6px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    text-align: start;
    min-inline-size: 0;
    cursor: pointer;
    transition: background-color 120ms ease, border-color 120ms ease;
  }

  .chord-select-btn:hover {
    background-color: var(--surface-hover);
    border-color: var(--border-subtle);
  }

  .chord-caret {
    font-size: 11px;
    color: var(--text-muted);
    transition: color 120ms ease;
  }

  .chord-select-btn:hover .chord-caret {
    color: var(--color-accent);
  }

  .chord-symbol {
    font-size: var(--text-chord);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.1;
    color: var(--text-primary);
  }

  .inline-symbol-form {
    flex: 1;
    min-inline-size: 0;
  }

  .inline-symbol-input {
    inline-size: 100%;
    min-block-size: 28px;
    padding-inline: 8px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
    font-size: var(--text-body);
    font-weight: 700;
    color: var(--text-primary);
    outline: none;
  }

  .roman-badge {
    font-family: var(--font-mono);
    font-size: var(--text-meta);
    font-weight: 500;
    color: var(--text-muted);
  }

  .voicing-switcher {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
    padding: 1px 2px;
  }

  .switcher-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 24px;
    min-block-size: 24px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.9rem;
    line-height: 1;
  }

  .switcher-btn:hover:not(:disabled) {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .voicing-counter {
    padding-inline: 4px;
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .diagram-region {
    display: block;
    inline-size: 100%;
    padding: var(--space-1) 0;
    border: 0;
    background: transparent;
    text-align: inherit;
    cursor: pointer;
  }

  .card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding-block-start: var(--space-1);
    border-block-start: 1px solid var(--border-subtle);
  }

  .fret-tab-summary {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
    letter-spacing: 0.04em;
  }

  .chord-lyric {
    font-size: var(--text-micro);
    color: var(--text-secondary);
    font-style: italic;
    line-height: 1.3;
  }

  .scale-overlay-badge {
    font-size: var(--text-micro);
    color: var(--color-bh-tonic);
    font-weight: 600;
  }

  .card-actions {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    opacity: 0.72;
    transition: opacity 120ms ease;
  }

  .chord-card:hover .card-actions,
  .chord-card:focus-within .card-actions,
  .chord-card.is-selected .card-actions {
    opacity: 1;
  }

  .card-action-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: 24px;
    min-block-size: 24px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.95rem;
    line-height: 1;
  }

  .card-action-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .card-action-btn.is-pinned {
    color: var(--color-accent);
  }

  .card-hover-only {
    opacity: 0;
  }

  .chord-card:hover .card-hover-only,
  .chord-card:focus-within .card-hover-only {
    opacity: 1;
  }

  @media (hover: none) {
    .card-actions,
    .card-hover-only {
      opacity: 1;
    }
  }

  @media (max-width: 640px) {
    .chord-card {
      padding: 10px 9px;
      gap: 6px;
    }

    .chord-symbol {
      font-size: 1.05rem;
    }

    .roman-badge {
      font-size: 0.6875rem;
    }

    .voicing-switcher {
      padding: 1px;
    }

    .switcher-btn {
      min-inline-size: 22px;
      min-block-size: 22px;
    }

    .voicing-counter {
      padding-inline: 2px;
      font-size: 0.625rem;
    }

    .inline-symbol-input {
      font-size: 16px;
    }
  }

  @media print {
    .voicing-switcher,
    .card-actions {
      display: none !important;
    }
  }
</style>

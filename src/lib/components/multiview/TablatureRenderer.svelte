<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    buildFingerstyleBar,
    FINGERSTYLE_PATTERN_OPTIONS,
    type FingerstylePatternId
  } from '../../engine/fingerstyleEngine';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { chordPickerStore } from '../../stores/chordPickerStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ChordCardItem } from '../../types/schema';
  import { openChordContextMenu } from '../../workspace/chordContextMenu';

  interface Props {
    chords: ChordCardItem[];
    tuning: string[];
    onPickChord?: (chord: ChordCardItem, event: MouseEvent) => void;
  }

  let { chords, tuning, onPickChord }: Props = $props();

  const selectedBarChord = $derived(
    chords.find((c) => c.id === (chartStore.selectedChordId ?? audioStore.activeChordId)) ??
      chords[0] ??
      null
  );

  function triggerChordPicker(chord: ChordCardItem, event: MouseEvent) {
    if (onPickChord) {
      onPickChord(chord, event);
    } else {
      chordPickerStore.openForChartChord(chord, event);
    }
  }

  const HEADER_WIDTH = 44;
  const STRING_GAP = 17;
  const ROW_TOP_Y_OFFSET = 60;
  const ROW_HEIGHT = 186;
  const ROW_STRIDE = 198;

  const barsPerRow = $derived(
    uiStore.isMobileViewport
      ? 2
      : Math.max(2, Math.min(6, chartStore.project.settings.gridColumns || 4))
  );
  const effectiveCols = $derived(
    chords.length > 0 && chords.length < barsPerRow ? chords.length : barsPerRow
  );
  const measureWidth = $derived(uiStore.fingerstyleEnabled ? 236 : 196);
  const rowCount = $derived(Math.max(1, Math.ceil(chords.length / barsPerRow)));
  const beatsPerBar = $derived(audioStore.activeCompas.beatsPerBar || 4);

  const stringLabels = $derived([...tuning].reverse().map((s) => s.replace(/\d+$/, '')));

  const totalWidth = $derived(HEADER_WIDTH + effectiveCols * measureWidth + 14);
  const totalHeight = $derived(rowCount * ROW_STRIDE + 8);

  const systemRows = $derived(
    Array.from({ length: rowCount }, (_, rowIdx) => {
      const rowY = rowIdx * ROW_STRIDE;
      const topY = rowY + ROW_TOP_Y_OFFSET;
      const startBar = rowIdx * barsPerRow;
      const barsInThisRow =
        chords.length === 0
          ? 1
          : Math.min(barsPerRow, Math.max(1, chords.length - startBar));
      const strings = stringLabels.map((label, sIdx) => ({
        label,
        y: topY + sIdx * STRING_GAP
      }));
      return {
        rowIdx,
        rowY,
        topY,
        lineEndX: HEADER_WIDTH + barsInThisRow * measureWidth,
        strings
      };
    })
  );

  const measures = $derived.by(() => {
    const mw = measureWidth;
    const perRow = barsPerRow;
    const keyLabel = chartStore.project.meta.key;
    const keyCenter = chartStore.project.theoryContext.keyCenter;
    const strCount = Math.max(1, tuning.length);

    return chords.map((chord, idx) => {
      const rowIdx = Math.floor(idx / perRow);
      const colIdx = idx % perRow;
      const rowY = rowIdx * ROW_STRIDE;
      const topY = rowY + ROW_TOP_Y_OFFSET;
      const xStart = HEADER_WIDTH + colIdx * mw;
      const xCenter = xStart + mw / 2;

      if (uiStore.fingerstyleEnabled) {
        const arrangement = buildFingerstyleBar(chord, tuning, {
          keyLabel,
          keyCenter,
          beatsPerBar,
          pattern: audioStore.fingerstylePattern,
          title: chartStore.project.meta.title,
          compasId: audioStore.compasId,
          timeSignature: chartStore.project.meta.timeSignature
        });

        const plucks = arrangement.plucks.map((p) => {
          const normBeat = Math.max(0, Math.min(beatsPerBar - 0.15, p.beat - 1));
          const x = xStart + 26 + (normBeat / beatsPerBar) * (mw - 46);
          const rowStringIdx = Math.max(0, Math.min(strCount - 1, strCount - 1 - p.stringIndex));
          return {
            ...p,
            x,
            y: topY + rowStringIdx * STRING_GAP
          };
        });

        return {
          chord,
          barNumber: idx + 1,
          rowY,
          topY,
          xStart,
          xCenter,
          arrangement,
          plucks,
          frets: [] as { sIdx: number; y: number; text: string }[]
        };
      }

      const frets = [...chord.voicing.frets].reverse().map((f, sIdx) => {
        let text = '0';
        if (f < 0) text = '×';
        else if (f > 0) {
          const offset = chord.voicing.baseFret > 1 ? chord.voicing.baseFret - 1 : 0;
          text = String(f + offset);
        }
        return {
          sIdx,
          y: topY + sIdx * STRING_GAP,
          text
        };
      });

      return {
        chord,
        barNumber: idx + 1,
        rowY,
        topY,
        xStart,
        xCenter,
        arrangement: null,
        plucks: [],
        frets
      };
    });
  });

  const activeMeasureContext = $derived.by(() => {
    if (!uiStore.fingerstyleEnabled) return null;
    const activeId = audioStore.activeChordId ?? chartStore.selectedChordId ?? chords[0]?.id;
    const found = measures.find((m) => m.chord.id === activeId) ?? measures[0];
    return found?.arrangement ?? null;
  });

  function findSectionIdForChord(chordId: string): string {
    return (
      chartStore.project.sections.find((s) => s.chords.some((c) => c.id === chordId))?.id ??
      chartStore.project.sections[0]?.id ??
      ''
    );
  }

  function requestAddFirstChord() {
    const firstSecId = chartStore.project.sections[0]?.id ?? 'sec-main';
    uiStore.requestAddChord(firstSecId);
  }

  function handleSelectAndAudition(chord: ChordCardItem) {
    if (suppressNextClick) return;
    chartStore.selectChord(chord.id);
    if (audioStore.isPlaying) {
      audioStore.jumpToChord(chord.id, () => chartStore.allChords);
    } else if (uiStore.fingerstyleEnabled) {
      audioStore.triggerPreviewFingerstyle(chord, tuning, chartStore.project.meta.bpm);
    } else {
      audioStore.triggerPreviewChord(chord.id, chord.voicing, tuning);
    }
  }

  let draggingChord = $state<{
    id: string;
    symbol: string;
    clientX: number;
    clientY: number;
  } | null>(null);
  let dropTargetChordId = $state<string | null>(null);
  let suppressNextClick = false;
  let dragTimer: number | null = null;
  let activePointerId: number | null = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let pendingChord: ChordCardItem | null = null;

  function cleanupMeasureDrag() {
    if (dragTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(dragTimer);
      dragTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
    }
    activePointerId = null;
    pendingChord = null;
  }

  onDestroy(() => cleanupMeasureDrag());

  function beginMeasureDrag(chord: ChordCardItem, clientX: number, clientY: number) {
    draggingChord = { id: chord.id, symbol: chord.symbol, clientX, clientY };
    dropTargetChordId = null;
    suppressNextClick = true;
  }

  function onWindowPointerMove(e: PointerEvent) {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    if (!draggingChord) {
      const dist = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
      if (dragTimer !== null) {
        if (dist > 10) cleanupMeasureDrag();
        return;
      }
      if (dist >= 7 && pendingChord) {
        beginMeasureDrag(pendingChord, e.clientX, e.clientY);
      } else {
        return;
      }
    }
    const current = draggingChord;
    if (!current) return;
    e.preventDefault();
    draggingChord = { id: current.id, symbol: current.symbol, clientX: e.clientX, clientY: e.clientY };
    const hit = document.elementFromPoint(e.clientX, e.clientY) as Element | null;
    const targetGroup = hit?.closest<HTMLElement | SVGElement>('[data-measure-chord-id]');
    const targetId = targetGroup?.dataset.measureChordId ?? null;
    dropTargetChordId = targetId && targetId !== current.id ? targetId : null;
  }

  function onWindowPointerUp(e: PointerEvent) {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    const activeDrag = draggingChord;
    const targetId = dropTargetChordId;
    draggingChord = null;
    dropTargetChordId = null;
    cleanupMeasureDrag();
    if (activeDrag) {
      if (targetId && targetId !== activeDrag.id) {
        chartStore.reorderChordAny(activeDrag.id, targetId);
      }
      window.setTimeout(() => {
        suppressNextClick = false;
      }, 90);
    }
  }

  function handleMeasurePointerDown(e: PointerEvent, chord: ChordCardItem) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cleanupMeasureDrag();
    activePointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    pendingChord = chord;

    if (e.pointerType === 'touch') {
      dragTimer = window.setTimeout(() => {
        dragTimer = null;
        if (pendingChord) beginMeasureDrag(pendingChord, dragStartX, dragStartY);
      }, 220);
    }

    window.addEventListener('pointermove', onWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
  }
</script>

<section class="tab-panel" aria-label="6-string tablature view">
  <header class="panel-header">
    <h2 class="panel-title">Guitar Tablature (TAB)</h2>
    <div class="panel-actions">
      <button
        type="button"
        class={['fingerstyle-toggle-btn', uiStore.fingerstyleEnabled && 'is-active']}
        aria-pressed={uiStore.fingerstyleEnabled}
        onclick={() => uiStore.toggleFingerstyle()}
      >
        ♪ Fingerstyle Melody: {uiStore.fingerstyleEnabled ? 'On' : 'Off'}
      </button>
      {#if uiStore.fingerstyleEnabled}
        <select
          class="fingerstyle-pattern-select"
          aria-label="Fingerstyle accompaniment pattern"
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
      {/if}
      <span class="panel-hint">{stringLabels.join(' · ')}</span>
      {#if selectedBarChord}
        <button
          type="button"
          class="panel-add-btn secondary-action-btn"
          title="Change selected bar's chord"
          onclick={(e) => triggerChordPicker(selectedBarChord, e)}
        >
          Change {selectedBarChord.symbol} ▾
        </button>
      {/if}
      <button
        type="button"
        class="panel-add-btn secondary-action-btn"
        onclick={requestAddFirstChord}
      >
        + Add Chord
      </button>
    </div>
  </header>

  {#if uiStore.fingerstyleEnabled}
    <div class="context-banner">
      <span class="context-pill">Key: <strong>{chartStore.project.meta.key}</strong></span>
      {#if activeMeasureContext}
        <span class="context-pill">
          Over <strong>{activeMeasureContext.symbol}</strong>
          {#if activeMeasureContext.romanNumeral}({activeMeasureContext.romanNumeral}){/if}
          · {activeMeasureContext.scaleLabel}
        </span>
      {/if}
      <span class="context-legend">
        <span class="legend-chip is-melody">Gold = Melody</span>
        <span>p/i/m/a = Picking</span>
      </span>
    </div>
  {/if}

  <div class="tab-scroll" role="region" aria-label="Guitar tablature sheet">
    <svg
      class="tab-svg"
      viewBox={`0 0 ${totalWidth} ${totalHeight}`}
      width="100%"
      role="img"
      aria-label="Synchronized guitar tablature"
    >
      {#each systemRows as sys (sys.rowIdx)}
        {#each sys.strings as row, sIdx (sIdx)}
          <text x="18" y={row.y + 4} class="string-label">{row.label}</text>
          <line
            x1={HEADER_WIDTH - 8}
            y1={row.y}
            x2={sys.lineEndX}
            y2={row.y}
            class="tab-string-line"
          />
        {/each}
      {/each}

      {#each measures as m (m.chord.id)}
        <g
          class={[
            'tab-measure-group',
            (audioStore.activeChordId === m.chord.id || chartStore.selectedChordId === m.chord.id) &&
              'is-active',
            draggingChord?.id === m.chord.id && 'is-dragging-source',
            dropTargetChordId === m.chord.id && 'is-drop-target'
          ]}
          data-measure-chord-id={m.chord.id}
          role="button"
          tabindex="0"
          aria-label={`TAB measure ${m.chord.symbol}`}
          onpointerdown={(e) => handleMeasurePointerDown(e, m.chord)}
          onclick={() => handleSelectAndAudition(m.chord)}
          oncontextmenu={(e) => {
            chartStore.selectChord(m.chord.id);
            openChordContextMenu(e, m.chord, findSectionIdForChord(m.chord.id), tuning);
          }}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSelectAndAudition(m.chord);
            }
          }}
        >
          <rect
            x={m.xStart + 2}
            y={m.rowY + 6}
            width={measureWidth - 4}
            height={ROW_HEIGHT - 12}
            rx="6"
            class="measure-bg"
          />

          <text x={m.xStart + 10} y={m.rowY + 21} class="bar-num-label">{m.barNumber}</text>
          <g
            class="chord-label-hit"
            role="button"
            tabindex="0"
            aria-label={`Change chord ${m.chord.symbol}`}
            onpointerdown={(e) => e.stopPropagation()}
            onclick={(e) => {
              e.stopPropagation();
              triggerChordPicker(m.chord, e);
            }}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                triggerChordPicker(m.chord, e as unknown as MouseEvent);
              }
            }}
          >
            <rect
              x={m.xCenter - 46}
              y={m.rowY + 8}
              width="92"
              height="20"
              rx="4"
              class="chord-label-pill"
            />
            <text x={m.xCenter} y={m.rowY + 23} class="chord-label">
              {m.chord.symbol} ▾
            </text>
          </g>

          <line
            x1={m.xStart + measureWidth}
            y1={m.topY}
            x2={m.xStart + measureWidth}
            y2={m.topY + 5 * STRING_GAP}
            class="tab-barline"
          />

          {#if uiStore.fingerstyleEnabled && m.arrangement}
            <text x={m.xCenter} y={m.rowY + 37} class="scale-sub-label">
              {m.arrangement.romanNumeral ? `${m.arrangement.romanNumeral} · ` : ''}{m.arrangement.scaleLabel}
            </text>

            {#each m.plucks as p (p.id)}
              {#if p.role === 'melody'}
                <rect
                  x={p.x - 10}
                  y={p.y - 7.5}
                  width="20"
                  height="15"
                  rx="4"
                  class="fret-pill-melody"
                />
                <text x={p.x} y={p.y + 4} class="fret-number is-melody">{p.fret}</text>
                <text x={p.x} y={m.rowY + 162} class="rh-finger is-melody">{p.rhFinger}</text>
                <text x={p.x} y={m.rowY + 174} class="melody-note-label">{p.noteName}</text>
              {:else}
                <rect
                  x={p.x - 9}
                  y={p.y - 7}
                  width="18"
                  height="14"
                  rx="3"
                  class="fret-mask"
                />
                <text x={p.x} y={p.y + 4} class="fret-number is-acc">{p.fret}</text>
                <text x={p.x} y={m.rowY + 162} class="rh-finger">{p.rhFinger}</text>
              {/if}
            {/each}
          {:else}
            {#each m.frets as fretItem (fretItem.sIdx)}
              <rect
                x={m.xCenter - 11}
                y={fretItem.y - 7}
                width="22"
                height="14"
                rx="3"
                class="fret-mask"
              />
              <text x={m.xCenter} y={fretItem.y + 4} class="fret-number">{fretItem.text}</text>
            {/each}
          {/if}
        </g>
      {/each}

      {#if chords.length === 0}
        <g
          class="empty-measure-group"
          role="button"
          tabindex="0"
          aria-label="Add first chord to tablature"
          onclick={requestAddFirstChord}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              requestAddFirstChord();
            }
          }}
        >
          <rect
            x={HEADER_WIDTH + 6}
            y="10"
            width={measureWidth - 10}
            height="132"
            rx="8"
            class="empty-measure-box"
          />
          <text x={HEADER_WIDTH + 6 + (measureWidth - 10) / 2} y="82" class="empty-measure-label">
            + Add Chord
          </text>
        </g>
      {/if}
    </svg>
  </div>

  {#if draggingChord}
    <div
      class="drag-ghost-pill"
      aria-hidden="true"
      style={`left: ${draggingChord.clientX}px; top: ${draggingChord.clientY}px;`}
    >
      ⋮⋮ {draggingChord.symbol}
    </div>
  {/if}
</section>

<style>
  .tab-panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
  }

  .panel-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .panel-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .fingerstyle-toggle-btn {
    min-block-size: 30px;
    padding: 0 11px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    color: var(--text-secondary);
    font-size: var(--text-micro);
    font-weight: 700;
  }

  .fingerstyle-toggle-btn.is-active {
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    border-color: transparent;
  }

  .fingerstyle-pattern-select {
    min-block-size: 30px;
    padding: 0 8px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
    color: var(--text-primary);
    font-size: var(--text-micro);
    font-weight: 600;
  }

  .context-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .context-pill strong {
    color: var(--text-primary);
  }

  .context-legend {
    margin-inline-start: auto;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .legend-chip.is-melody {
    color: var(--color-accent);
    font-weight: 700;
  }

  .panel-add-btn {
    min-block-size: 28px;
    padding: 0 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-primary);
  }

  .empty-measure-group {
    cursor: pointer;
  }

  .empty-measure-box {
    fill: var(--surface-panel);
    fill-opacity: 0.55;
    stroke: var(--border-strong);
    stroke-dasharray: 4 3;
  }

  .empty-measure-group:hover .empty-measure-box {
    stroke: var(--color-accent);
    fill-opacity: 0.85;
  }

  .empty-measure-label {
    font-size: 12px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--color-accent);
  }

  .panel-title {
    font-size: var(--text-micro);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-muted);
  }

  .panel-hint {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .tab-scroll {
    inline-size: 100%;
    overflow: visible;
  }

  .tab-svg {
    display: block;
    inline-size: 100%;
    block-size: auto;
  }

  .bar-num-label {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 600;
    fill: var(--text-muted);
    opacity: 0.72;
  }

  .string-label {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    text-anchor: middle;
    fill: var(--text-muted);
  }

  .tab-string-line {
    stroke: var(--fretboard-fret);
    stroke-width: 1;
  }

  .tab-barline {
    stroke: var(--border-strong);
    stroke-width: 1.2;
  }

  .tab-measure-group {
    cursor: grab;
  }

  .tab-measure-group.is-dragging-source {
    opacity: 0.38;
    cursor: grabbing;
  }

  .measure-bg {
    fill: transparent;
    stroke: transparent;
  }

  .tab-measure-group:hover .measure-bg {
    fill: var(--surface-hover);
  }

  .tab-measure-group.is-drop-target .measure-bg {
    fill: var(--surface-active);
    stroke: var(--color-accent);
    stroke-width: 2;
    stroke-dasharray: 4 2;
  }

  .drag-ghost-pill {
    position: fixed;
    z-index: 95;
    transform: translate(-50%, -125%);
    padding: 5px 12px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-pill);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    font-size: 0.85rem;
    font-weight: 700;
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
    pointer-events: none;
  }

  .tab-measure-group.is-active .measure-bg {
    fill: var(--surface-active);
    stroke: var(--color-playhead);
    stroke-width: 1.2;
  }

  .chord-label {
    font-size: 12px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--text-primary);
  }

  .chord-label-hit {
    cursor: pointer;
  }

  .chord-label-pill {
    fill: transparent;
    stroke: transparent;
    transition: fill 120ms ease, stroke 120ms ease;
  }

  .chord-label-hit:hover .chord-label-pill {
    fill: var(--surface-hover);
    stroke: var(--border-subtle);
  }

  .chord-label-hit:hover .chord-label {
    fill: var(--color-accent);
  }

  .scale-sub-label {
    font-size: 9px;
    font-weight: 600;
    text-anchor: middle;
    fill: var(--text-muted);
  }

  .fret-mask {
    fill: var(--surface-card);
  }

  .tab-measure-group.is-active .fret-mask {
    fill: var(--surface-panel);
  }

  .fret-pill-melody {
    fill: var(--color-accent);
  }

  .fret-number {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--text-primary);
  }

  .fret-number.is-melody {
    fill: var(--color-accent-text);
  }

  .fret-number.is-acc {
    fill: var(--text-secondary);
    font-weight: 600;
  }

  .rh-finger {
    font-family: var(--font-mono);
    font-size: 9px;
    text-anchor: middle;
    fill: var(--text-muted);
  }

  .rh-finger.is-melody {
    fill: var(--color-accent);
    font-weight: 700;
  }

  .melody-note-label {
    font-family: var(--font-mono);
    font-size: 9px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--color-accent);
  }

  @media (max-width: 767px) {
    .tab-panel {
      padding: 12px;
    }

    .panel-hint {
      display: none;
    }

    .fingerstyle-toggle-btn,
    .panel-add-btn {
      min-block-size: 36px;
    }
  }
</style>

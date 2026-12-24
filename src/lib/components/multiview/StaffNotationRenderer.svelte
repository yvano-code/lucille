<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Note } from 'tonal';
  import {
    buildFingerstyleBar,
    FINGERSTYLE_PATTERN_OPTIONS,
    type FingerstylePatternId
  } from '../../engine/fingerstyleEngine';
  import { getVoicingMidiNotes } from '../../engine/voicingEngine';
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

  const CLEF_WIDTH = 50;
  const LINE_GAP = 10;
  const ROW_TOP_STAFF_OFFSET = 76; // Leaves 30px clean space below chord/scale labels
  const ROW_HEIGHT = 186;
  const ROW_STRIDE = 198;

  const LETTER_STEP: Record<string, number> = {
    C: 0,
    D: 1,
    E: 2,
    F: 3,
    G: 4,
    A: 5,
    B: 6
  };

  function midiToStaffPosition(soundingMidi: number, topStaffY: number): {
    y: number;
    accidental: string;
    label: string;
    diatonicStep: number;
  } {
    const writtenMidi = soundingMidi + 12; // Treble 8vb guitar convention
    const noteName = Note.fromMidi(writtenMidi);
    const soundingName = Note.fromMidi(soundingMidi);
    const match = noteName.match(/^([A-G])([#b]?)(-?\d+)$/);
    if (!match) {
      return { y: topStaffY + 40, accidental: '', label: soundingName, diatonicStep: 30 };
    }
    const [, letter, acc, octStr] = match;
    const oct = Number(octStr);
    const diatonicStep = oct * 7 + (LETTER_STEP[letter] ?? 0);
    const e4Step = 4 * 7 + 2;
    const y = topStaffY + 4 * LINE_GAP - (diatonicStep - e4Step) * (LINE_GAP / 2);

    return {
      y,
      accidental: acc === '#' ? '♯' : acc === 'b' ? '♭' : '',
      label: soundingName,
      diatonicStep
    };
  }

  function computeLedgerYs(ys: number[], topStaffY: number): number[] {
    const ledgerYs: number[] = [];
    for (const y of ys) {
      for (let ly = topStaffY + 5 * LINE_GAP; ly <= y + 1; ly += LINE_GAP) {
        if (!ledgerYs.includes(ly)) ledgerYs.push(ly);
      }
      for (let ly = topStaffY - LINE_GAP; ly >= y - 1; ly -= LINE_GAP) {
        if (!ledgerYs.includes(ly)) ledgerYs.push(ly);
      }
    }
    return ledgerYs;
  }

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
  const totalWidth = $derived(CLEF_WIDTH + effectiveCols * measureWidth + 14);
  const totalHeight = $derived(rowCount * ROW_STRIDE + 8);
  const beatsPerBar = $derived(audioStore.activeCompas.beatsPerBar || 4);

  const systemRows = $derived(
    Array.from({ length: rowCount }, (_, rowIdx) => {
      const rowY = rowIdx * ROW_STRIDE;
      const topStaffY = rowY + ROW_TOP_STAFF_OFFSET;
      const startBar = rowIdx * barsPerRow;
      const barsInThisRow =
        chords.length === 0
          ? 1
          : Math.min(barsPerRow, Math.max(1, chords.length - startBar));
      return {
        rowIdx,
        rowY,
        topStaffY,
        lineEndX: CLEF_WIDTH + barsInThisRow * measureWidth
      };
    })
  );

  const renderedMeasures = $derived.by(() => {
    const mw = measureWidth;
    const perRow = barsPerRow;
    const keyLabel = chartStore.project.meta.key;
    const keyCenter = chartStore.project.theoryContext.keyCenter;

    return chords.map((chord, idx) => {
      const rowIdx = Math.floor(idx / perRow);
      const colIdx = idx % perRow;
      const rowY = rowIdx * ROW_STRIDE;
      const topStaffY = rowY + ROW_TOP_STAFF_OFFSET;
      const xStart = CLEF_WIDTH + colIdx * mw;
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

        const pluckEvents = arrangement.plucks.map((p) => {
          const pos = midiToStaffPosition(p.midi, topStaffY);
          const normBeat = Math.max(0, Math.min(beatsPerBar - 0.15, p.beat - 1));
          const x = xStart + 26 + (normBeat / beatsPerBar) * (mw - 46);
          return {
            ...p,
            ...pos,
            x,
            stemUp: pos.y >= topStaffY + 2 * LINE_GAP,
            isHalfOrLong: p.durationBeats >= 2
          };
        });

        const ledgerGroups = pluckEvents.map((ev) => ({
          x: ev.x,
          ys: computeLedgerYs([ev.y], topStaffY)
        }));

        return {
          chord,
          barNumber: idx + 1,
          rowY,
          topStaffY,
          xStart,
          xCenter,
          arrangement,
          pluckEvents,
          ledgerGroups,
          notes: [] as { y: number; accidental: string; label: string; diatonicStep: number; dx: number }[],
          ledgerYs: [] as number[]
        };
      }

      const midis = getVoicingMidiNotes(chord.voicing, tuning).sort((a, b) => a - b);
      const rawNotes = midis.map((midi) => midiToStaffPosition(midi, topStaffY));
      const notes = rawNotes.map((n, nIdx) => {
        const prev = rawNotes[nIdx - 1];
        const dx = prev && Math.abs(n.diatonicStep - prev.diatonicStep) <= 1 ? 11 : 0;
        return { ...n, dx };
      });
      const ledgerYs = computeLedgerYs(notes.map((n) => n.y), topStaffY);

      return {
        chord,
        barNumber: idx + 1,
        rowY,
        topStaffY,
        xStart,
        xCenter,
        arrangement: null,
        pluckEvents: [],
        ledgerGroups: [],
        notes,
        ledgerYs
      };
    });
  });

  const activeMeasureContext = $derived.by(() => {
    if (!uiStore.fingerstyleEnabled) return null;
    const activeId = audioStore.activeChordId ?? chartStore.selectedChordId ?? chords[0]?.id;
    const found = renderedMeasures.find((m) => m.chord.id === activeId) ?? renderedMeasures[0];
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

<section class="staff-panel" aria-label="Standard staff notation view">
  <header class="panel-header">
    <h2 class="panel-title">Standard Notation (Treble 8vb)</h2>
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
      <span class="panel-hint">Click measure to audition</span>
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
        <i class="legend-dot is-melody" aria-hidden="true"></i> Melody
        <i class="legend-dot is-acc" aria-hidden="true"></i> Thumb/Arp
      </span>
    </div>
  {/if}

  <div class="staff-scroll" role="region" aria-label="Staff notation sheet">
    <svg
      class="staff-svg"
      viewBox={`0 0 ${totalWidth} ${totalHeight}`}
      width="100%"
      role="img"
      aria-label="Synchronized guitar staff notation"
    >
      {#each systemRows as sys (sys.rowIdx)}
        <text x="16" y={sys.topStaffY + 34} class="clef-glyph">𝄞</text>
        <text x="18" y={sys.topStaffY + 48} class="clef-8vb">8</text>

        {#each [0, 1, 2, 3, 4] as lineIdx (lineIdx)}
          <line
            x1="12"
            y1={sys.topStaffY + lineIdx * LINE_GAP}
            x2={sys.lineEndX}
            y2={sys.topStaffY + lineIdx * LINE_GAP}
            class="staff-line"
          />
        {/each}
      {/each}

      {#each renderedMeasures as m (m.chord.id)}
        <g
          class={[
            'measure-group',
            (audioStore.activeChordId === m.chord.id || chartStore.selectedChordId === m.chord.id) &&
              'is-active',
            draggingChord?.id === m.chord.id && 'is-dragging-source',
            dropTargetChordId === m.chord.id && 'is-drop-target'
          ]}
          data-measure-chord-id={m.chord.id}
          role="button"
          tabindex="0"
          aria-label={`Staff measure ${m.chord.symbol}`}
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

          <line
            x1={m.xStart + measureWidth}
            y1={m.topStaffY}
            x2={m.xStart + measureWidth}
            y2={m.topStaffY + 4 * LINE_GAP}
            class="bar-line"
          />

          <text x={m.xStart + 10} y={m.rowY + 22} class="bar-num-label">{m.barNumber}</text>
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
              y={m.rowY + 9}
              width="92"
              height="21"
              rx="4"
              class="chord-label-pill"
            />
            <text x={m.xCenter} y={m.rowY + 24} class="chord-label">
              {m.chord.symbol} ▾
            </text>
          </g>

          {#if uiStore.fingerstyleEnabled && m.arrangement}
            <text x={m.xCenter} y={m.rowY + 38} class="scale-sub-label">
              {m.arrangement.romanNumeral ? `${m.arrangement.romanNumeral} · ` : ''}{m.arrangement.scaleLabel}
            </text>

            {#each m.ledgerGroups as lg, lgIdx (`${m.chord.id}-lg-${lgIdx}`)}
              {#each lg.ys as ly (ly)}
                <line x1={lg.x - 9} y1={ly} x2={lg.x + 9} y2={ly} class="ledger-line" />
              {/each}
            {/each}

            {#each m.pluckEvents as ev (ev.id)}
              {#if ev.role === 'melody'}
                <line
                  x1={ev.stemUp ? ev.x + 4.8 : ev.x - 4.8}
                  y1={ev.y}
                  x2={ev.stemUp ? ev.x + 4.8 : ev.x - 4.8}
                  y2={ev.stemUp ? ev.y - 22 : ev.y + 22}
                  class="melody-stem"
                />
                {#if ev.accidental}
                  <text x={ev.x - 11} y={ev.y + 4} class="accidental-text is-melody">
                    {ev.accidental}
                  </text>
                {/if}
                <ellipse
                  cx={ev.x}
                  cy={ev.y}
                  rx="5.4"
                  ry="4"
                  transform={`rotate(-18 ${ev.x} ${ev.y})`}
                  class={['notehead', 'is-melody', ev.isHalfOrLong && 'is-half']}
                />
                <text x={ev.x} y={m.rowY + 168} class="melody-pitch-label">{ev.label}</text>
              {:else}
                {#if ev.accidental}
                  <text x={ev.x - 10} y={ev.y + 4} class="accidental-text is-acc">
                    {ev.accidental}
                  </text>
                {/if}
                <ellipse
                  cx={ev.x}
                  cy={ev.y}
                  rx="4.3"
                  ry="3.2"
                  transform={`rotate(-18 ${ev.x} ${ev.y})`}
                  class="notehead is-acc"
                />
              {/if}
            {/each}
          {:else}
            {#each m.ledgerYs as ly (ly)}
              <line
                x1={m.xCenter - 12}
                y1={ly}
                x2={m.xCenter + 18}
                y2={ly}
                class="ledger-line"
              />
            {/each}

            {#each m.notes as note, nIdx (`${m.chord.id}-${nIdx}`)}
              {#if note.accidental}
                <text x={m.xCenter - 14 + note.dx} y={note.y + 4} class="accidental-text">
                  {note.accidental}
                </text>
              {/if}
              <ellipse
                cx={m.xCenter + note.dx}
                cy={note.y}
                rx="5.4"
                ry="4"
                transform={`rotate(-18 ${m.xCenter + note.dx} ${note.y})`}
                class="notehead"
              />
            {/each}

            <text x={m.xCenter} y={m.rowY + 166} class="pitch-list">
              {m.notes.map((n) => n.label).join(' ')}
            </text>
          {/if}
        </g>
      {/each}

      {#if chords.length === 0}
        <g
          class="empty-measure-group"
          role="button"
          tabindex="0"
          aria-label="Add first chord to staff"
          onclick={requestAddFirstChord}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              requestAddFirstChord();
            }
          }}
        >
          <rect
            x={CLEF_WIDTH + 8}
            y="14"
            width={measureWidth - 12}
            height="136"
            rx="8"
            class="empty-measure-box"
          />
          <text x={CLEF_WIDTH + 8 + (measureWidth - 12) / 2} y="82" class="empty-measure-label">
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
  .staff-panel {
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
    gap: 6px;
  }

  .legend-dot {
    display: inline-block;
    inline-size: 8px;
    block-size: 8px;
    border-radius: 50%;
  }

  .legend-dot.is-melody {
    background-color: var(--color-accent);
  }

  .legend-dot.is-acc {
    background-color: var(--text-muted);
    opacity: 0.55;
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
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .staff-scroll {
    inline-size: 100%;
    overflow: visible;
  }

  .staff-svg {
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

  .clef-glyph {
    font-size: 38px;
    fill: var(--text-secondary);
  }

  .clef-8vb {
    font-size: 10px;
    font-weight: 700;
    fill: var(--text-muted);
  }

  .staff-line {
    stroke: var(--fretboard-fret);
    stroke-width: 1;
  }

  .bar-line {
    stroke: var(--border-strong);
    stroke-width: 1.2;
  }

  .ledger-line {
    stroke: var(--fretboard-string);
    stroke-width: 1.1;
  }

  .measure-group {
    cursor: grab;
  }

  .measure-group.is-dragging-source {
    opacity: 0.38;
    cursor: grabbing;
  }

  .measure-bg {
    fill: transparent;
    stroke: transparent;
  }

  .measure-group:hover .measure-bg {
    fill: var(--surface-hover);
  }

  .measure-group.is-drop-target .measure-bg {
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

  .measure-group.is-active .measure-bg {
    fill: var(--surface-active);
    stroke: var(--color-playhead);
    stroke-width: 1.2;
  }

  .chord-label {
    font-size: 13px;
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

  .notehead {
    fill: var(--fretboard-dot);
  }

  .notehead.is-melody {
    fill: var(--color-accent);
  }

  .notehead.is-melody.is-half {
    fill: var(--surface-card);
    stroke: var(--color-accent);
    stroke-width: 2;
  }

  .notehead.is-acc {
    fill: var(--text-muted);
    opacity: 0.45;
  }

  .melody-stem {
    stroke: var(--color-accent);
    stroke-width: 1.6;
  }

  .measure-group.is-active .notehead:not(.is-acc):not(.is-half) {
    fill: var(--color-accent);
  }

  .accidental-text {
    font-size: 12px;
    fill: var(--text-secondary);
    text-anchor: middle;
  }

  .accidental-text.is-melody {
    fill: var(--color-accent);
    font-weight: 700;
  }

  .accidental-text.is-acc {
    fill: var(--text-muted);
    opacity: 0.5;
    font-size: 10px;
  }

  .pitch-list {
    font-family: var(--font-mono);
    font-size: 9px;
    text-anchor: middle;
    fill: var(--text-muted);
  }

  .melody-pitch-label {
    font-family: var(--font-mono);
    font-size: 9.5px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--color-accent);
  }

  @media (max-width: 767px) {
    .staff-panel {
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

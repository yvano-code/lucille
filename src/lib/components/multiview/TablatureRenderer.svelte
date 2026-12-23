<script lang="ts">
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ChordCardItem } from '../../types/schema';
  import { openChordContextMenu } from '../../workspace/chordContextMenu';

  interface Props {
    chords: ChordCardItem[];
    tuning: string[];
  }

  let { chords, tuning }: Props = $props();

  const MEASURE_WIDTH = 120;
  const HEADER_WIDTH = 44;
  const STRING_GAP = 16;
  const TOP_Y = 34;

  const stringRows = $derived(
    [...tuning].reverse().map((s, idx) => ({
      label: s.replace(/\d+$/, ''),
      y: TOP_Y + idx * STRING_GAP
    }))
  );

  const totalWidth = $derived(HEADER_WIDTH + Math.max(1, chords.length) * MEASURE_WIDTH + 16);

  const measures = $derived(
    chords.map((chord, idx) => {
      const xStart = HEADER_WIDTH + idx * MEASURE_WIDTH;
      const xCenter = xStart + MEASURE_WIDTH / 2;
      const frets = [...chord.voicing.frets].reverse().map((f, sIdx) => {
        let text = '0';
        if (f < 0) text = '×';
        else if (f > 0) {
          const offset = chord.voicing.baseFret > 1 ? chord.voicing.baseFret - 1 : 0;
          text = String(f + offset);
        }
        return {
          sIdx,
          y: TOP_Y + sIdx * STRING_GAP,
          text
        };
      });
      return {
        chord,
        xStart,
        xCenter,
        frets
      };
    })
  );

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
    chartStore.selectChord(chord.id);
    if (audioStore.isPlaying) {
      audioStore.jumpToChord(chord.id, () => chartStore.allChords);
    } else {
      audioStore.triggerPreviewChord(chord.id, chord.voicing, tuning);
    }
  }
</script>

<section class="tab-panel" aria-label="6-string tablature view">
  <header class="panel-header">
    <h2 class="panel-title">Guitar Tablature (TAB)</h2>
    <div class="panel-actions">
      <span class="panel-hint">{stringRows.map((r) => r.label).join(' · ')}</span>
      <button
        type="button"
        class="panel-add-btn secondary-action-btn"
        onclick={requestAddFirstChord}
      >
        + Add Chord
      </button>
    </div>
  </header>

  <div class="tab-scroll">
    <svg
      class="tab-svg"
      viewBox={`0 0 ${totalWidth} 138`}
      width={totalWidth}
      height="138"
      role="img"
      aria-label="Synchronized guitar tablature"
    >
      {#each stringRows as row, sIdx (sIdx)}
        <text x="18" y={row.y + 4} class="string-label">{row.label}</text>
        <line
          x1={HEADER_WIDTH - 8}
          y1={row.y}
          x2={totalWidth - 8}
          y2={row.y}
          class="tab-string-line"
        />
      {/each}

      {#each measures as m (m.chord.id)}
        <g
          class={[
            'tab-measure-group',
            (audioStore.activeChordId === m.chord.id || chartStore.selectedChordId === m.chord.id) &&
              'is-active'
          ]}
          role="button"
          tabindex="0"
          aria-label={`TAB measure ${m.chord.symbol}`}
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
            y="6"
            width={MEASURE_WIDTH - 4}
            height="124"
            rx="6"
            class="measure-bg"
          />

          <text x={m.xCenter} y="20" class="chord-label">{m.chord.symbol}</text>

          <line
            x1={m.xStart + MEASURE_WIDTH}
            y1={TOP_Y}
            x2={m.xStart + MEASURE_WIDTH}
            y2={TOP_Y + 5 * STRING_GAP}
            class="tab-barline"
          />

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
            width={MEASURE_WIDTH - 10}
            height="116"
            rx="8"
            class="empty-measure-box"
          />
          <text x={HEADER_WIDTH + 6 + (MEASURE_WIDTH - 10) / 2} y="74" class="empty-measure-label">
            + Add Chord
          </text>
        </g>
      {/if}
    </svg>
  </div>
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
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
  }

  .panel-add-btn {
    min-block-size: 26px;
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
    overflow-x: auto;
  }

  .tab-svg {
    display: block;
    min-inline-size: 100%;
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
    cursor: pointer;
  }

  .measure-bg {
    fill: transparent;
    stroke: transparent;
  }

  .tab-measure-group:hover .measure-bg {
    fill: var(--surface-hover);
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

  .fret-mask {
    fill: var(--surface-card);
  }

  .tab-measure-group.is-active .fret-mask {
    fill: var(--surface-panel);
  }

  .fret-number {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--text-primary);
  }
</style>

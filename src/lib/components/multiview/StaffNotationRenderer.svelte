<script lang="ts">
  import { Note } from 'tonal';
  import { getVoicingMidiNotes } from '../../engine/voicingEngine';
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

  const MEASURE_WIDTH = 136;
  const CLEF_WIDTH = 46;
  const LINE_GAP = 10;
  const TOP_STAFF_Y = 48; // F5 line; E4 bottom line is TOP_STAFF_Y + 4 * LINE_GAP = 88

  // Treble-8vb guitar sounding MIDI -> diatonic step relative to E4 (MIDI 64 -> written E5, or sounding E3 -> written E4)
  // Standard guitar notation is written 1 octave higher than sounding (treble-8vb).
  const LETTER_STEP: Record<string, number> = {
    C: 0,
    D: 1,
    E: 2,
    F: 3,
    G: 4,
    A: 5,
    B: 6
  };

  function midiToStaffPosition(soundingMidi: number): {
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
      return { y: TOP_STAFF_Y + 40, accidental: '', label: soundingName, diatonicStep: 30 };
    }
    const [, letter, acc, octStr] = match;
    const oct = Number(octStr);
    const diatonicStep = oct * 7 + (LETTER_STEP[letter] ?? 0);
    // E4 (octave 4, step 2 -> 30) sits on bottom staff line (y = 88)
    const e4Step = 4 * 7 + 2;
    const y = TOP_STAFF_Y + 4 * LINE_GAP - (diatonicStep - e4Step) * (LINE_GAP / 2);

    return {
      y,
      accidental: acc === '#' ? '♯' : acc === 'b' ? '♭' : '',
      label: soundingName,
      diatonicStep
    };
  }

  const totalWidth = $derived(CLEF_WIDTH + Math.max(1, chords.length) * MEASURE_WIDTH + 16);

  const renderedMeasures = $derived.by(() => {
    return chords.map((chord, idx) => {
      const midis = getVoicingMidiNotes(chord.voicing, tuning).sort((a, b) => a - b);
      const rawNotes = midis.map(midiToStaffPosition);

      // Offset adjacent seconds horizontally so clusters stay crisp
      const notes = rawNotes.map((n, nIdx) => {
        const prev = rawNotes[nIdx - 1];
        const dx = prev && Math.abs(n.diatonicStep - prev.diatonicStep) <= 1 ? 11 : 0;
        return { ...n, dx };
      });

      const ledgerYs: number[] = [];
      for (const n of notes) {
        // Below E4 (y > 88): ledger lines at C4 (98), A3 (108), F3 (118)
        for (let ly = TOP_STAFF_Y + 5 * LINE_GAP; ly <= n.y + 1; ly += LINE_GAP) {
          if (!ledgerYs.includes(ly)) ledgerYs.push(ly);
        }
        // Above F5 (y < 48): ledger lines at A5 (38), C6 (28)
        for (let ly = TOP_STAFF_Y - LINE_GAP; ly >= n.y - 1; ly -= LINE_GAP) {
          if (!ledgerYs.includes(ly)) ledgerYs.push(ly);
        }
      }

      const xCenter = CLEF_WIDTH + idx * MEASURE_WIDTH + MEASURE_WIDTH / 2;
      return {
        chord,
        xStart: CLEF_WIDTH + idx * MEASURE_WIDTH,
        xCenter,
        notes,
        ledgerYs
      };
    });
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
    chartStore.selectChord(chord.id);
    if (audioStore.isPlaying) {
      audioStore.jumpToChord(chord.id, () => chartStore.allChords);
    } else {
      audioStore.triggerPreviewChord(chord.id, chord.voicing, tuning);
    }
  }
</script>

<section class="staff-panel" aria-label="Standard staff notation view">
  <header class="panel-header">
    <h2 class="panel-title">Standard Notation (Treble 8vb)</h2>
    <div class="panel-actions">
      <span class="panel-hint">Click measure to audition · Right-click for options</span>
      <button
        type="button"
        class="panel-add-btn secondary-action-btn"
        onclick={requestAddFirstChord}
      >
        + Add Chord
      </button>
    </div>
  </header>

  <div class="staff-scroll">
    <svg
      class="staff-svg"
      viewBox={`0 0 ${totalWidth} 154`}
      width={totalWidth}
      height="154"
      role="img"
      aria-label="Synchronized guitar staff notation"
    >
      <!-- Clef label -->
      <text x="16" y="82" class="clef-glyph">𝄞</text>
      <text x="18" y="96" class="clef-8vb">8</text>

      <!-- 5 Staff lines -->
      {#each [0, 1, 2, 3, 4] as lineIdx (lineIdx)}
        <line
          x1="12"
          y1={TOP_STAFF_Y + lineIdx * LINE_GAP}
          x2={totalWidth - 8}
          y2={TOP_STAFF_Y + lineIdx * LINE_GAP}
          class="staff-line"
        />
      {/each}

      {#each renderedMeasures as m (m.chord.id)}
        <g
          class={[
            'measure-group',
            (audioStore.activeChordId === m.chord.id || chartStore.selectedChordId === m.chord.id) &&
              'is-active'
          ]}
          role="button"
          tabindex="0"
          aria-label={`Staff measure ${m.chord.symbol}`}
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
            y="8"
            width={MEASURE_WIDTH - 4}
            height="140"
            rx="6"
            class="measure-bg"
          />

          <!-- Measure barline -->
          <line
            x1={m.xStart + MEASURE_WIDTH}
            y1={TOP_STAFF_Y}
            x2={m.xStart + MEASURE_WIDTH}
            y2={TOP_STAFF_Y + 4 * LINE_GAP}
            class="bar-line"
          />

          <!-- Chord symbol -->
          <text x={m.xCenter} y="24" class="chord-label">{m.chord.symbol}</text>

          <!-- Ledger lines -->
          {#each m.ledgerYs as ly (ly)}
            <line
              x1={m.xCenter - 12}
              y1={ly}
              x2={m.xCenter + 18}
              y2={ly}
              class="ledger-line"
            />
          {/each}

          <!-- Noteheads -->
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

          <!-- Pitch badges below measure -->
          <text x={m.xCenter} y="140" class="pitch-list">
            {m.notes.map((n) => n.label).join(' ')}
          </text>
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
            width={MEASURE_WIDTH - 12}
            height="126"
            rx="8"
            class="empty-measure-box"
          />
          <text x={CLEF_WIDTH + 8 + (MEASURE_WIDTH - 12) / 2} y="73" class="empty-measure-label">
            + Add Chord
          </text>
        </g>
      {/if}
    </svg>
  </div>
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
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .staff-scroll {
    overflow-x: auto;
    padding-block-end: var(--space-1);
  }

  .staff-svg {
    display: block;
    min-inline-size: 100%;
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
    cursor: pointer;
  }

  .measure-bg {
    fill: transparent;
    stroke: transparent;
  }

  .measure-group:hover .measure-bg {
    fill: var(--surface-hover);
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

  .notehead {
    fill: var(--fretboard-dot);
  }

  .measure-group.is-active .notehead {
    fill: var(--color-accent);
  }

  .accidental-text {
    font-size: 12px;
    fill: var(--text-secondary);
    text-anchor: middle;
  }

  .pitch-list {
    font-family: var(--font-mono);
    font-size: 9px;
    text-anchor: middle;
    fill: var(--text-muted);
  }
</style>

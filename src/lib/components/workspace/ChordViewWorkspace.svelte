<script lang="ts">
  import { Chord } from 'tonal';
  import { getTuningPreset, QUICK_CHORD_SUGGESTIONS } from '../../engine/chordDb';
  import { getVoicingsForTuning } from '../../engine/voicingEngine';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { chordPickerStore } from '../../stores/chordPickerStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ChordCardItem } from '../../types/schema';
  import StaffNotationRenderer from '../multiview/StaffNotationRenderer.svelte';
  import TablatureRenderer from '../multiview/TablatureRenderer.svelte';
  import FretboardSvg from './FretboardSvg.svelte';

  type DisplayFormat = 'chord' | 'staff' | 'tab' | 'all';
  type ViewerLayout = 'grid' | 'list';

  let slotCount = $state<1 | 2>(1);
  let activeSlot = $state<0 | 1>(0);
  let viewerLayout = $state<ViewerLayout>('grid');
  let displayFormat = $state<DisplayFormat>('chord');
  let viewerScale = $state(1.0);
  let searchQuery = $state('');

  let slotSymbols = $state<[string, string]>(['Cmaj7', 'F7']);
  let slotVoicingIndices = $state<[number, number]>([0, 0]);
  let searchInputEl: HTMLInputElement | undefined = $state();

  const tuning = $derived(chartStore.project.settings.tuning);
  const tuningPreset = $derived(chartStore.project.settings.tuningPreset);
  const activeTuningMeta = $derived(getTuningPreset(tuningPreset));
  const scalePct = $derived(Math.round(viewerScale * 100));

  const EXTENDED_SUGGESTIONS = $derived.by(() => {
    const chartSymbols = chartStore.allChords.map((c) => c.symbol);
    const merged = Array.from(new Set([...chartSymbols, ...QUICK_CHORD_SUGGESTIONS]));
    const q = searchQuery.trim().toLowerCase();
    if (!q) return merged.slice(0, 14);
    const filtered = merged.filter((s) => s.toLowerCase().includes(q));
    const typedValid = !Chord.get(searchQuery.trim()).empty;
    if (typedValid && !filtered.some((s) => s.toLowerCase() === q)) {
      return [searchQuery.trim(), ...filtered].slice(0, 14);
    }
    return filtered.slice(0, 14);
  });

  const resolvedSlots = $derived.by(() => {
    const indices = slotCount === 1 ? [0] : [0, 1];
    return indices.map((idx) => {
      const symbol = slotSymbols[idx];
      const voicings = getVoicingsForTuning(symbol, tuning, tuningPreset);
      const safeLen = Math.max(1, voicings.length);
      const vIdx = ((slotVoicingIndices[idx] % safeLen) + safeLen) % safeLen;
      const voicing = voicings[vIdx] ?? {
        frets: [-1, -1, -1, -1, -1, -1],
        fingers: [0, 0, 0, 0, 0, 0],
        baseFret: 1,
        barres: []
      };
      const info = Chord.get(symbol);
      const card: ChordCardItem = {
        id: `cv-slot-${idx}-${symbol}`,
        symbol,
        pinnedVoicing: true,
        voicingIndex: vIdx,
        voicings,
        voicing
      };
      return {
        idx: idx as 0 | 1,
        symbol,
        voicing,
        voicingIndex: vIdx,
        voicingCount: voicings.length,
        notes: info.notes,
        intervals: info.intervals,
        card
      };
    });
  });

  const cardsForNotation = $derived(resolvedSlots.map((s) => s.card));

  function setSlotChord(slotIdx: 0 | 1, symbol: string, playAudio = true) {
    const clean = symbol.trim();
    if (!clean) return;
    const nextSyms: [string, string] = [...slotSymbols] as [string, string];
    nextSyms[slotIdx] = clean;
    slotSymbols = nextSyms;

    const nextIdx: [number, number] = [...slotVoicingIndices] as [number, number];
    nextIdx[slotIdx] = 0;
    slotVoicingIndices = nextIdx;

    if (playAudio) {
      const voicings = getVoicingsForTuning(clean, tuning, tuningPreset);
      if (voicings[0]) {
        audioStore.triggerPreviewChord(`cv-${slotIdx}`, voicings[0], tuning);
      }
    }
  }

  function stepVoicing(slotIdx: 0 | 1, delta: -1 | 1) {
    const slot = resolvedSlots.find((s) => s.idx === slotIdx);
    if (!slot || slot.voicingCount <= 1) return;
    const nextIdx: [number, number] = [...slotVoicingIndices] as [number, number];
    nextIdx[slotIdx] = (slot.voicingIndex + delta + slot.voicingCount) % slot.voicingCount;
    slotVoicingIndices = nextIdx;

    const voicings = getVoicingsForTuning(slot.symbol, tuning, tuningPreset);
    const nextVoicing = voicings[nextIdx[slotIdx]];
    if (nextVoicing) {
      audioStore.triggerPreviewChord(`cv-${slotIdx}`, nextVoicing, tuning);
    }
  }

  function playSlot(slotIdx: 0 | 1) {
    const slot = resolvedSlots.find((s) => s.idx === slotIdx);
    if (!slot) return;
    audioStore.triggerPreviewChord(slot.card.id, slot.voicing, tuning);
  }

  function formatFrets(frets: number[], baseFret: number): string {
    return frets
      .map((f) => {
        if (f < 0) return 'x';
        if (f === 0) return '0';
        return String(baseFret > 1 ? f + baseFret - 1 : f);
      })
      .join(' ');
  }

  function openViewerChordPicker(slotIdx: 0 | 1, event: MouseEvent | { clientX?: number; clientY?: number }) {
    activeSlot = slotIdx;
    const current = slotSymbols[slotIdx];
    chordPickerStore.open({
      currentSymbol: current,
      titleLabel: slotCount === 2 ? `Viewer Chord ${slotIdx + 1} · ${current}` : `Change Chord · ${current}`,
      anchorX: event.clientX,
      anchorY: event.clientY,
      onSelect: (nextSymbol: string) => setSlotChord(slotIdx, nextSymbol, true)
    });
  }

  function handleSearchSubmit(e: SubmitEvent) {
    e.preventDefault();
    const target = activeSlot === 1 && slotCount === 2 ? 1 : 0;
    const pick = EXTENDED_SUGGESTIONS[0] ?? searchQuery.trim();
    if (pick) {
      setSlotChord(target, pick, true);
    }
  }

  function addSlotToChart(slotIdx: 0 | 1) {
    const slot = resolvedSlots.find((s) => s.idx === slotIdx);
    if (!slot) return;
    const firstSec = chartStore.project.sections[0]?.id ?? 'sec-main';
    chartStore.addChordToSection(firstSec, slot.symbol, {
      preferredVoicingIndex: slot.voicingIndex
    });
  }
</script>

<div class="viewer-root" style={`--viewer-scale: ${viewerScale};`}>
  <header class="cv-top-bar">
    <div class="cv-title-wrap">
      <h1 class="cv-title">Viewer</h1>
      <span class="cv-subtitle">
        Focused chord lookup &amp; voicing spotlight · {activeTuningMeta.shortLabel}
      </span>
    </div>

    <div class="cv-dock" role="toolbar" aria-label="Viewer controls">
      <div class="cv-seg-group" role="group" aria-label="Number of chords">
        <button
          type="button"
          class={['cv-chip-tab', slotCount === 1 && 'is-active']}
          aria-pressed={slotCount === 1}
          onclick={() => {
            slotCount = 1;
            activeSlot = 0;
          }}
        >
          1 Chord
        </button>
        <button
          type="button"
          class={['cv-chip-tab', slotCount === 2 && 'is-active']}
          aria-pressed={slotCount === 2}
          onclick={() => (slotCount = 2)}
        >
          2 Chords
        </button>
      </div>

      <span class="dock-sep" aria-hidden="true"></span>

      <div class="cv-seg-group" role="group" aria-label="Viewer layout">
        <button
          type="button"
          class={['cv-chip-tab', viewerLayout === 'grid' && 'is-active']}
          aria-pressed={viewerLayout === 'grid'}
          onclick={() => (viewerLayout = 'grid')}
        >
          Grid
        </button>
        <button
          type="button"
          class={['cv-chip-tab', viewerLayout === 'list' && 'is-active']}
          aria-pressed={viewerLayout === 'list'}
          onclick={() => (viewerLayout = 'list')}
        >
          List
        </button>
      </div>

      <span class="dock-sep" aria-hidden="true"></span>

      <div class="cv-size-control">
        <label for="viewer-size-range" class="cv-size-label tabular-nums">
          Size {scalePct}%
        </label>
        <input
          id="viewer-size-range"
          type="range"
          min="0.7"
          max="1.4"
          step="0.05"
          bind:value={viewerScale}
        />
      </div>

      <span class="dock-sep" aria-hidden="true"></span>

      <div class="cv-underline-tabs" role="group" aria-label="Chord display format">
        <button
          type="button"
          class={['cv-under-tab', displayFormat === 'chord' && 'is-active']}
          aria-pressed={displayFormat === 'chord'}
          onclick={() => (displayFormat = 'chord')}
        >
          Chord Form
        </button>
        <button
          type="button"
          class={['cv-under-tab', displayFormat === 'staff' && 'is-active']}
          aria-pressed={displayFormat === 'staff'}
          onclick={() => (displayFormat = 'staff')}
        >
          Staff
        </button>
        <button
          type="button"
          class={['cv-under-tab', displayFormat === 'tab' && 'is-active']}
          aria-pressed={displayFormat === 'tab'}
          onclick={() => (displayFormat = 'tab')}
        >
          TAB
        </button>
        <button
          type="button"
          class={['cv-under-tab', displayFormat === 'all' && 'is-active']}
          aria-pressed={displayFormat === 'all'}
          onclick={() => (displayFormat = 'all')}
        >
          All 3
        </button>
      </div>
    </div>
  </header>

  <section class="cv-search-panel" aria-label="Simple chord search">
    <form class="cv-search-form" onsubmit={handleSearchSubmit}>
      {#if slotCount === 2}
        <div class="slot-target-pills" role="group" aria-label="Target chord slot">
          <button
            type="button"
            class={['slot-target-pill', activeSlot === 0 && 'is-active']}
            onclick={() => {
              activeSlot = 0;
              searchInputEl?.focus();
            }}
          >
            Chord 1 ({slotSymbols[0]})
          </button>
          <button
            type="button"
            class={['slot-target-pill', activeSlot === 1 && 'is-active']}
            onclick={() => {
              activeSlot = 1;
              searchInputEl?.focus();
            }}
          >
            Chord 2 ({slotSymbols[1]})
          </button>
          <button
            type="button"
            class="slot-target-pill"
            title="Swap Chord 1 and Chord 2"
            onclick={() => {
              slotSymbols = [slotSymbols[1], slotSymbols[0]];
              slotVoicingIndices = [slotVoicingIndices[1], slotVoicingIndices[0]];
            }}
          >
            ⇄ Swap
          </button>
        </div>
      {/if}

      <div class="cv-search-input-wrap">
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          bind:this={searchInputEl}
          type="search"
          class="cv-search-input"
          aria-label="Search chord symbol"
          placeholder="Search chord (e.g. Cm7, F7alt, Bbmaj7, D/F#)…"
          bind:value={searchQuery}
        />
        <button type="submit" class="cv-go-btn">Show</button>
      </div>
    </form>

    <div class="cv-suggestions-row" aria-label="Quick chord picks">
      {#each EXTENDED_SUGGESTIONS as sym (sym)}
        <button
          type="button"
          class={[
            'cv-quick-chip',
            (slotCount === 1 ? slotSymbols[0] === sym : slotSymbols[activeSlot] === sym) && 'is-active'
          ]}
          onclick={() => setSlotChord(slotCount === 2 ? activeSlot : 0, sym, true)}
        >
          {sym}
        </button>
      {/each}
    </div>
  </section>

  {#if displayFormat === 'chord' || displayFormat === 'all'}
    {#if viewerLayout === 'list'}
      <section class="cv-list-stage" aria-label="Chord list view">
        {#each resolvedSlots as slot (slot.idx)}
          <article
            class={['cv-list-row', slotCount === 2 && activeSlot === slot.idx && 'is-focused-slot']}
          >
            <button
              type="button"
              class="cv-card-backdrop-hit"
              tabindex="-1"
              aria-hidden="true"
              onclick={() => {
                activeSlot = slot.idx;
                playSlot(slot.idx);
              }}
            ></button>

            <div class="cv-list-info">
              <div class="cv-card-title-group">
                {#if slotCount === 2}
                  <span class="cv-slot-badge">Slot {slot.idx + 1}</span>
                {/if}
                <button
                  type="button"
                  class="cv-chord-pick-btn"
                  title="Click to select a different chord"
                  onclick={(e) => {
                    e.stopPropagation();
                    openViewerChordPicker(slot.idx, e);
                  }}
                >
                  <span class="cv-chord-name">{slot.symbol}</span>
                  <span class="cv-chord-caret" aria-hidden="true">▾</span>
                </button>
              </div>
              {#if slot.notes.length > 0}
                <span class="cv-notes-line">{slot.notes.join(' · ')}</span>
              {/if}
              <div class="cv-meta-facts">
                <span class="cv-frets tabular-nums">{formatFrets(slot.voicing.frets, slot.voicing.baseFret)}</span>
                {#if slot.intervals.length > 0}
                  <span class="cv-intervals">{slot.intervals.join(' · ')}</span>
                {/if}
              </div>
            </div>

            <div class="cv-list-diagram">
              <FretboardSvg symbol={slot.symbol} voicing={slot.voicing} {tuning} />
            </div>

            <div class="cv-list-controls">
              <div
                class="voicing-switcher"
                role="group"
                aria-label={`Voicings for ${slot.symbol}`}
              >
                <button
                  type="button"
                  class="switcher-btn"
                  aria-label="Previous voicing"
                  disabled={slot.voicingCount <= 1}
                  onclick={() => stepVoicing(slot.idx, -1)}
                >
                  ‹
                </button>
                <span class="voicing-counter tabular-nums">
                  {slot.voicingIndex + 1}/{Math.max(1, slot.voicingCount)}
                </span>
                <button
                  type="button"
                  class="switcher-btn"
                  aria-label="Next voicing"
                  disabled={slot.voicingCount <= 1}
                  onclick={() => stepVoicing(slot.idx, 1)}
                >
                  ›
                </button>
              </div>

              <div class="cv-footer-actions">
                <button type="button" class="cv-play-btn" onclick={() => playSlot(slot.idx)}>
                  ▶ Play
                </button>
                <button
                  type="button"
                  class="cv-add-btn secondary-action-btn"
                  onclick={() => {
                    addSlotToChart(slot.idx);
                    uiStore.setActiveView('chords');
                  }}
                >
                  + Add to Chart
                </button>
              </div>
            </div>
          </article>
        {/each}
      </section>
    {:else}
      <section class={['cv-cards-stage', slotCount === 2 ? 'is-two' : 'is-one']} aria-label="Chord grid view">
        {#each resolvedSlots as slot (slot.idx)}
          <article
            class={['cv-spotlight-card', slotCount === 2 && activeSlot === slot.idx && 'is-focused-slot']}
          >
            <button
              type="button"
              class="cv-card-backdrop-hit"
              tabindex="-1"
              aria-hidden="true"
              onclick={() => {
                activeSlot = slot.idx;
                playSlot(slot.idx);
              }}
            ></button>
            <header class="cv-card-header">
              <div class="cv-card-title-group">
                {#if slotCount === 2}
                  <span class="cv-slot-badge">Slot {slot.idx + 1}</span>
                {/if}
                <button
                  type="button"
                  class="cv-chord-pick-btn"
                  title="Click to select a different chord"
                  onclick={(e) => {
                    e.stopPropagation();
                    openViewerChordPicker(slot.idx, e);
                  }}
                >
                  <span class="cv-chord-name">{slot.symbol}</span>
                  <span class="cv-chord-caret" aria-hidden="true">▾</span>
                </button>
                {#if slot.notes.length > 0}
                  <span class="cv-notes-line">{slot.notes.join(' · ')}</span>
                {/if}
              </div>

              <div class="cv-card-header-right">
                <div
                  class="voicing-switcher"
                  role="group"
                  aria-label={`Voicings for ${slot.symbol}`}
                >
                  <button
                    type="button"
                    class="switcher-btn"
                    aria-label="Previous voicing"
                    disabled={slot.voicingCount <= 1}
                    onclick={() => stepVoicing(slot.idx, -1)}
                  >
                    ‹
                  </button>
                  <span class="voicing-counter tabular-nums">
                    {slot.voicingIndex + 1}/{Math.max(1, slot.voicingCount)}
                  </span>
                  <button
                    type="button"
                    class="switcher-btn"
                    aria-label="Next voicing"
                    disabled={slot.voicingCount <= 1}
                    onclick={() => stepVoicing(slot.idx, 1)}
                  >
                    ›
                  </button>
                </div>
              </div>
            </header>

            <div class={['cv-diagram-box', slotCount === 1 && 'is-large']}>
              <FretboardSvg symbol={slot.symbol} voicing={slot.voicing} {tuning} />
            </div>

            <footer class="cv-card-footer">
              <div class="cv-meta-facts">
                <span class="cv-frets tabular-nums">{formatFrets(slot.voicing.frets, slot.voicing.baseFret)}</span>
                {#if slot.intervals.length > 0}
                  <span class="cv-intervals">{slot.intervals.join(' · ')}</span>
                {/if}
              </div>

              <div class="cv-footer-actions">
                <button
                  type="button"
                  class="cv-play-btn"
                  onclick={() => playSlot(slot.idx)}
                >
                  ▶ Play
                </button>
                <button
                  type="button"
                  class="cv-add-btn secondary-action-btn"
                  onclick={() => {
                    addSlotToChart(slot.idx);
                    uiStore.setActiveView('chords');
                  }}
                >
                  + Add to Chart
                </button>
              </div>
            </footer>
          </article>
        {/each}
      </section>
    {/if}
  {/if}

  {#if displayFormat === 'staff' || displayFormat === 'all'}
    <div class="cv-notation-scale">
      <StaffNotationRenderer
        chords={cardsForNotation}
        {tuning}
        onPickChord={(c, ev) => {
          const slotIdx: 0 | 1 = c.id.includes('-1-') ? 1 : 0;
          openViewerChordPicker(slotIdx, ev);
        }}
      />
    </div>
  {/if}

  {#if displayFormat === 'tab' || displayFormat === 'all'}
    <div class="cv-notation-scale">
      <TablatureRenderer
        chords={cardsForNotation}
        {tuning}
        onPickChord={(c, ev) => {
          const slotIdx: 0 | 1 = c.id.includes('-1-') ? 1 : 0;
          openViewerChordPicker(slotIdx, ev);
        }}
      />
    </div>
  {/if}
</div>

<style>
  .viewer-root {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .cv-top-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-block-end: var(--space-3);
    border-block-end: 1px solid var(--border-subtle);
  }

  .cv-title-wrap {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .cv-title {
    font-size: var(--text-title);
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
  }

  .cv-chord-pick-btn {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    padding: 2px 7px;
    margin-inline-start: -7px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    cursor: pointer;
    transition: background-color 120ms ease, border-color 120ms ease;
  }

  .cv-chord-pick-btn:hover {
    background-color: var(--surface-hover);
    border-color: var(--border-subtle);
  }

  .cv-chord-caret {
    font-size: 13px;
    color: var(--text-muted);
  }

  .cv-chord-pick-btn:hover .cv-chord-caret {
    color: var(--color-accent);
  }

  .cv-subtitle {
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  /* Distinct architectural Viewer dock (deliberately different from the chrome HUD capsule) */
  .cv-dock {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 6px 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
    background-color: var(--surface-panel);
  }

  .dock-sep {
    inline-size: 1px;
    block-size: 18px;
    background-color: var(--border-subtle);
  }

  .cv-seg-group {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .cv-chip-tab {
    min-block-size: 26px;
    padding-inline: 10px;
    border: 1px solid transparent;
    border-radius: var(--radius-pill);
    background: transparent;
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .cv-chip-tab:hover {
    color: var(--text-primary);
    background-color: var(--surface-hover);
  }

  .cv-chip-tab.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  .cv-size-control {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .cv-size-label {
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
    min-inline-size: 62px;
  }

  .cv-size-control input[type='range'] {
    inline-size: 86px;
  }

  .cv-underline-tabs {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }

  .cv-under-tab {
    position: relative;
    min-block-size: 28px;
    padding: 2px 10px;
    border: 0;
    border-block-end: 2px solid transparent;
    background: transparent;
    font-size: var(--text-meta);
    font-weight: 500;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .cv-under-tab:hover {
    color: var(--text-primary);
  }

  .cv-under-tab.is-active {
    color: var(--text-primary);
    font-weight: 700;
    border-block-end-color: var(--color-accent);
  }

  .cv-search-panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
  }

  .cv-search-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .slot-target-pills {
    display: inline-flex;
    gap: 4px;
  }

  .slot-target-pill {
    min-block-size: 32px;
    padding-inline: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .slot-target-pill.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  .cv-search-input-wrap {
    flex: 1;
    min-inline-size: 220px;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-block-size: 38px;
    padding: 3px 4px 3px 12px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    background-color: var(--surface-canvas);
    color: var(--text-muted);
  }

  .cv-search-input-wrap:focus-within {
    border-color: var(--color-accent);
  }

  .cv-search-input {
    flex: 1;
    min-inline-size: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font-size: var(--text-body);
    outline: none;
  }

  .cv-go-btn {
    min-block-size: 30px;
    padding-inline: 14px;
    border: 0;
    border-radius: var(--radius-pill);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .cv-suggestions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .cv-quick-chip {
    min-block-size: 26px;
    padding: 2px 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .cv-quick-chip:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .cv-quick-chip.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  .cv-cards-stage {
    display: grid;
    gap: var(--space-4);
  }

  .cv-cards-stage.is-one {
    grid-template-columns: minmax(260px, calc(520px * var(--viewer-scale, 1)));
    justify-content: center;
  }

  .cv-cards-stage.is-two {
    grid-template-columns: repeat(2, minmax(240px, calc(460px * var(--viewer-scale, 1))));
    justify-content: center;
  }

  .cv-spotlight-card,
  .cv-list-row {
    position: relative;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    background-color: var(--surface-card);
    cursor: pointer;
    transition: border-color 140ms ease;
  }

  .cv-spotlight-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: calc(var(--space-5) * var(--viewer-scale, 1));
  }

  .cv-spotlight-card:hover,
  .cv-spotlight-card.is-focused-slot,
  .cv-list-row:hover,
  .cv-list-row.is-focused-slot {
    border-color: var(--color-accent);
  }

  .cv-card-backdrop-hit {
    position: absolute;
    inset: 0;
    z-index: 0;
    border: 0;
    border-radius: inherit;
    background: transparent;
  }

  .cv-card-header,
  .cv-diagram-box,
  .cv-card-footer,
  .cv-list-info,
  .cv-list-diagram,
  .cv-list-controls {
    position: relative;
    z-index: 1;
  }

  .cv-diagram-box,
  .cv-list-diagram {
    pointer-events: none;
  }

  .cv-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .cv-card-title-group {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2);
  }

  .cv-slot-badge {
    padding: 2px 7px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    font-weight: 700;
    color: var(--text-muted);
  }

  .cv-chord-name {
    font-size: calc(1.6rem * var(--viewer-scale, 1));
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
  }

  .cv-notes-line {
    font-size: var(--text-meta);
    color: var(--color-accent);
    font-weight: 600;
  }

  .cv-diagram-box {
    max-inline-size: calc(280px * var(--viewer-scale, 1));
    margin-inline: auto;
    inline-size: 100%;
  }

  .cv-diagram-box.is-large {
    max-inline-size: calc(330px * var(--viewer-scale, 1));
  }

  .cv-card-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-block-start: var(--space-3);
    border-block-start: 1px solid var(--border-subtle);
  }

  .cv-list-stage {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    max-inline-size: 980px;
    margin-inline: auto;
    inline-size: 100%;
  }

  .cv-list-row {
    display: grid;
    grid-template-columns: minmax(170px, 1fr) calc(155px * var(--viewer-scale, 1)) auto;
    align-items: center;
    gap: var(--space-4);
    padding: calc(var(--space-3) * var(--viewer-scale, 1)) var(--space-4);
  }

  .cv-list-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-inline-size: 0;
  }

  .cv-list-diagram {
    inline-size: calc(150px * var(--viewer-scale, 1));
  }

  .cv-list-controls {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--space-2);
  }

  .cv-meta-facts {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .cv-frets,
  .cv-intervals {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .cv-footer-actions {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  .cv-play-btn {
    min-block-size: 30px;
    padding-inline: 12px;
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .cv-add-btn {
    min-block-size: 30px;
    padding-inline: 12px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    font-size: var(--text-meta);
    font-weight: 600;
    color: var(--text-primary);
  }

  .voicing-switcher {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    padding: 1px 2px;
  }

  .switcher-btn {
    min-inline-size: 26px;
    min-block-size: 26px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--text-secondary);
    font-size: 1rem;
  }

  .voicing-counter {
    padding-inline: 6px;
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .cv-notation-scale {
    transform-origin: top center;
  }

  @media (max-width: 820px) {
    .cv-cards-stage.is-two {
      grid-template-columns: 1fr;
    }

    .cv-list-row {
      grid-template-columns: 1fr auto;
    }

    .cv-list-diagram {
      display: none;
    }
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .viewer-root {
      gap: 10px;
    }

    .cv-top-bar {
      flex-direction: column;
      align-items: stretch;
      gap: 6px;
      padding-block-end: 8px;
    }

    .cv-title-wrap {
      display: none;
    }

    .cv-dock {
      max-inline-size: 100%;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 6px;
      padding: 6px 8px;
    }

    .dock-sep {
      display: none;
    }

    .cv-chip-tab,
    .cv-under-tab {
      min-block-size: 34px;
      padding-inline: 10px;
    }

    .cv-size-control {
      display: none;
    }

    .cv-search-panel {
      padding: 10px;
      gap: 8px;
    }

    .cv-search-input-wrap {
      min-block-size: 42px;
    }

    .cv-search-input {
      font-size: 16px;
    }

    .cv-go-btn {
      min-block-size: 34px;
    }

    .cv-suggestions-row {
      flex-wrap: nowrap;
      overflow-x: auto;
      padding-bottom: 2px;
    }

    .cv-quick-chip {
      flex-shrink: 0;
      min-block-size: 32px;
    }

    .cv-spotlight-card {
      padding: 12px;
    }

    .cv-play-btn,
    .cv-add-btn {
      min-block-size: 38px;
    }
  }
</style>

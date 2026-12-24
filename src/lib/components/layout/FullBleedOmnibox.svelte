<script lang="ts">
  import { Chord } from 'tonal';
  import type { ProgressionTemplate } from '../../data/progressionCatalog';
  import type { SongProgressionRecord } from '../../data/songCatalog';
  import { guitarSynth } from '../../engine/audioSynth';
  import { QUICK_CHORD_SUGGESTIONS } from '../../engine/chordDb';
  import {
    getTransposedProgressionChords,
    searchProgressions,
    searchSongs
  } from '../../engine/songGenerator';
  import {
    mapArpeggioToFretboard,
    SCALE_CATALOG,
    type ArpeggioTypeId,
    type BoxPositionFilter,
    type ScaleDefinition
  } from '../../engine/theoryEngine';
  import { getVoicingsForTuning } from '../../engine/voicingEngine';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { libraryStore } from '../../stores/libraryStore.svelte';
  import { theoryStore } from '../../stores/theoryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import FretboardSvg from '../workspace/FretboardSvg.svelte';

  type OmniboxScope = 'all' | 'chords' | 'arpeggios' | 'progressions' | 'songs' | 'scales' | 'tags';

  interface OmniboxItem {
    id: string;
    scope: Exclude<OmniboxScope, 'all'>;
    title: string;
    meta: string;
    chordSymbol?: string;
    arpType?: ArpeggioTypeId;
    progression?: ProgressionTemplate;
    detectedKey?: string | null;
    song?: SongProgressionRecord;
    scale?: ScaleDefinition;
    scaleRoot?: string;
    tag?: string;
  }

  const SCOPES: { id: OmniboxScope; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'chords', label: 'Chords' },
    { id: 'arpeggios', label: 'Arpeggios' },
    { id: 'progressions', label: 'Progressions' },
    { id: 'songs', label: 'Songs' },
    { id: 'scales', label: 'Scales' },
    { id: 'tags', label: 'Tags' }
  ];

  const TARGET_KEYS = ['', 'C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

  let inputEl: HTMLInputElement | undefined = $state();
  let scopesEl: HTMLDivElement | undefined = $state();
  let scopePillLeft = $state(0);
  let scopePillWidth = $state(0);
  let scopePillReady = $state(false);
  let query = $state('');
  let scope = $state<OmniboxScope>('all');
  let selectedId = $state<string>('');
  let voicingStepIdx = $state(0);
  let arpBoxStep = $state<1 | 2 | 3 | 4 | 5>(1);
  let targetKey = $state('');

  function syncScopePill() {
    if (!scopesEl) return;
    const activeBtn = scopesEl.querySelector<HTMLButtonElement>('.scope-chip.is-active');
    if (!activeBtn) return;
    scopePillLeft = activeBtn.offsetLeft;
    scopePillWidth = activeBtn.offsetWidth;
    scopePillReady = true;
  }

  $effect(() => {
    if (uiStore.searchOpen) {
      queueMicrotask(() => {
        inputEl?.focus();
        syncScopePill();
      });
    }
  });

  $effect(() => {
    void scope;
    queueMicrotask(syncScopePill);
  });

  const allItems = $derived.by<OmniboxItem[]>(() => {
    const q = query.trim();
    const lower = q.toLowerCase();
    const items: OmniboxItem[] = [];

    // 1. Chords
    const chordMatches = q
      ? QUICK_CHORD_SUGGESTIONS.filter((s) => s.toLowerCase().includes(lower))
      : QUICK_CHORD_SUGGESTIONS.slice(0, 8);
    const parsedTyped = q ? Chord.get(q) : null;
    const chordList =
      parsedTyped && !parsedTyped.empty && !chordMatches.some((m) => m.toLowerCase() === lower)
        ? [q, ...chordMatches]
        : chordMatches;

    for (const sym of chordList.slice(0, 8)) {
      const info = Chord.get(sym);
      items.push({
        id: `chord:${sym}`,
        scope: 'chords',
        title: sym,
        meta: info.notes.length > 0 ? info.notes.join(' · ') : 'Chord voicing',
        chordSymbol: sym
      });
    }

    // 2. Arpeggios
    const arpSeed =
      parsedTyped && !parsedTyped.empty
        ? [q]
        : [chartStore.selectedChord?.symbol ?? 'Cm7', 'F7', 'Bbmaj7', 'Am7b5'];
    const arpTypes: { type: ArpeggioTypeId; suffix: string }[] = [
      { type: 'seventh', suffix: '7th Arpeggio' },
      { type: 'shell', suffix: 'Shell (1-3-7)' }
    ];
    for (const sym of arpSeed.slice(0, 3)) {
      for (const t of arpTypes) {
        const mapped = mapArpeggioToFretboard(
          sym,
          t.type,
          chartStore.project.settings.tuning,
          12
        );
        const id = `arp:${sym}:${t.type}`;
        if (
          !q ||
          sym.toLowerCase().includes(lower) ||
          t.suffix.toLowerCase().includes(lower) ||
          'arpeggio'.includes(lower)
        ) {
          items.push({
            id,
            scope: 'arpeggios',
            title: `${sym} · ${t.suffix}`,
            meta: `${mapped.notes.join(' · ')} (${mapped.degreeLabels.join(' ')})`,
            chordSymbol: sym,
            arpType: t.type
          });
        }
      }
    }

    // 3. Progressions
    const progSearch = searchProgressions(q);
    const progSlice = scope === 'progressions' ? progSearch.results : progSearch.results.slice(0, 8);
    for (const prog of progSlice) {
      const previewChords = getTransposedProgressionChords(
        prog,
        progSearch.detectedKey ?? undefined
      );
      const keyBadge = progSearch.detectedKey
        ? `${progSearch.detectedKey}${prog.isMinor ? 'm' : ''}`
        : prog.defaultKey;
      items.push({
        id: `prog:${prog.id}`,
        scope: 'progressions',
        title: prog.title,
        meta: `${prog.category} · ${keyBadge} · ${previewChords.slice(0, 6).join(' → ')}`,
        progression: prog,
        detectedKey: progSearch.detectedKey
      });
    }

    // 4. Songs
    const songMatches = searchSongs(q);
    const songSlice = scope === 'songs' ? songMatches : songMatches.slice(0, 6);
    for (const song of songSlice) {
      items.push({
        id: `song:${song.id}`,
        scope: 'songs',
        title: song.title,
        meta: `${song.artist ?? 'Standard'} · ${song.defaultKey} · ${song.defaultBpm} BPM`,
        song
      });
    }

    // 5. Scales
    const scaleRoot = parsedTyped?.tonic || chartStore.project.theoryContext.keyCenter || 'Bb';
    for (const sc of SCALE_CATALOG) {
      if (
        !q ||
        sc.name.toLowerCase().includes(lower) ||
        sc.family.toLowerCase().includes(lower) ||
        scaleRoot.toLowerCase() === lower
      ) {
        items.push({
          id: `scale:${sc.id}`,
          scope: 'scales',
          title: `${scaleRoot} ${sc.name}`,
          meta: sc.family.replace(/_/g, ' '),
          scale: sc,
          scaleRoot
        });
      }
    }

    // 6. Tags
    for (const tagEntry of libraryStore.allTags) {
      if (!q || tagEntry.name.toLowerCase().includes(lower)) {
        items.push({
          id: `tag:${tagEntry.name}`,
          scope: 'tags',
          title: `#${tagEntry.name}`,
          meta: `${tagEntry.count} chart${tagEntry.count === 1 ? '' : 's'} in library`,
          tag: tagEntry.name
        });
      }
    }

    return items;
  });

  const visibleItems = $derived(
    scope === 'all' ? allItems.slice(0, 28) : allItems.filter((item) => item.scope === scope)
  );

  const activeItem = $derived(
    visibleItems.find((i) => i.id === selectedId) ?? visibleItems[0] ?? null
  );

  const activeChordVoicings = $derived.by(() => {
    if (!activeItem || activeItem.scope !== 'chords' || !activeItem.chordSymbol) return [];
    return getVoicingsForTuning(
      activeItem.chordSymbol,
      chartStore.project.settings.tuning,
      chartStore.project.settings.tuningPreset
    );
  });

  const activeVoicing = $derived.by(() => {
    if (activeChordVoicings.length === 0) return null;
    const idx = ((voicingStepIdx % activeChordVoicings.length) + activeChordVoicings.length) % activeChordVoicings.length;
    return { voicing: activeChordVoicings[idx], index: idx, total: activeChordVoicings.length };
  });

  const activeArpeggioPreview = $derived.by(() => {
    if (!activeItem || activeItem.scope !== 'arpeggios' || !activeItem.chordSymbol) return null;
    return mapArpeggioToFretboard(
      activeItem.chordSymbol,
      activeItem.arpType ?? 'seventh',
      chartStore.project.settings.tuning,
      12
    );
  });

  const activeProgressionChords = $derived.by(() => {
    if (!activeItem || activeItem.scope !== 'progressions' || !activeItem.progression) return [];
    const effectiveKey = targetKey || activeItem.detectedKey || undefined;
    return getTransposedProgressionChords(activeItem.progression, effectiveKey);
  });

  function ensureChordGridVisible() {
    uiStore.closeTuner();
    uiStore.setWorkspaceSurface('editor');
    if (uiStore.activeView === 'chord_view') {
      uiStore.setActiveView(uiStore.fingerstyleEnabled ? 'combined_3in1' : 'chords');
    }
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

  let previewTimerIds: number[] = [];

  function clearPreviewTimers() {
    for (const id of previewTimerIds) {
      window.clearTimeout(id);
    }
    previewTimerIds = [];
  }

  function closeOmnibox() {
    clearPreviewTimers();
    guitarSynth.stopAllNotes();
    uiStore.closeSearch();
    query = '';
  }

  function selectItem(item: OmniboxItem) {
    selectedId = item.id;
    voicingStepIdx = 0;
  }

  function handleInsertChord() {
    if (!activeItem?.chordSymbol) return;
    chartStore.addChordToActiveSection(activeItem.chordSymbol, activeVoicing?.index);
    ensureChordGridVisible();
    closeOmnibox();
  }

  function handlePlayChord() {
    if (!activeVoicing) return;
    clearPreviewTimers();
    audioStore.stopTransport();
    guitarSynth.strumVoicing(activeVoicing.voicing, chartStore.project.settings.tuning, {
      strumDelayMs: 26,
      direction: 'down',
      stopPrevious: true
    });
  }

  function handleOpenArpeggioExplorer() {
    if (!activeItem?.chordSymbol) return;
    theoryStore.setArpeggioType(activeItem.arpType ?? 'seventh');
    theoryStore.setBoxFilter(arpBoxStep as BoxPositionFilter);
    uiStore.closeTuner();
    if (uiStore.inspectorTab !== 'theory') {
      uiStore.setInspectorTab('theory');
    }
    uiStore.setWorkspaceSurface('editor');
    closeOmnibox();
  }

  function handlePlayArpeggioPreview() {
    if (!activeArpeggioPreview) return;
    clearPreviewTimers();
    audioStore.stopTransport();
    const notes = activeArpeggioPreview.notes;
    if (notes.length > 0) {
      guitarSynth.playNoteNames([...notes, `${notes[0]}4`], 'scale', 0.19);
    }
  }

  function handleInsertProgression() {
    if (!activeItem?.progression) return;
    const effectiveKey = targetKey || activeItem.detectedKey || undefined;
    chartStore.insertProgressionRecord(activeItem.progression, effectiveKey);
    ensureChordGridVisible();
    closeOmnibox();
  }

  async function handleOpenProgressionChart() {
    if (!activeItem?.progression) return;
    const effectiveKey = targetKey || activeItem.detectedKey || undefined;
    await chartStore.openFromProgressionRecord(activeItem.progression, effectiveKey);
    ensureChordGridVisible();
    closeOmnibox();
  }

  function handlePlayProgressionPreview() {
    if (activeProgressionChords.length === 0) return;
    clearPreviewTimers();
    audioStore.stopTransport();
    guitarSynth.stopAllNotes();
    const tuning = chartStore.project.settings.tuning;
    const preset = chartStore.project.settings.tuningPreset;
    activeProgressionChords.slice(0, 6).forEach((sym, idx) => {
      const voicings = getVoicingsForTuning(sym, tuning, preset);
      const v = voicings[0];
      if (!v) return;
      const tid = window.setTimeout(() => {
        guitarSynth.strumVoicing(v, tuning, { strumDelayMs: 22, direction: 'down' });
      }, idx * 420);
      previewTimerIds.push(tid);
    });
  }

  async function handleOpenSong() {
    if (!activeItem?.song) return;
    clearPreviewTimers();
    await chartStore.openFromSongRecord(activeItem.song, targetKey || undefined);
    ensureChordGridVisible();
    closeOmnibox();
  }

  function handleOpenScale() {
    if (!activeItem?.scale) return;
    theoryStore.applySuggestion(activeItem.scaleRoot ?? 'Bb', activeItem.scale.id);
    uiStore.closeTuner();
    if (uiStore.inspectorTab !== 'theory') {
      uiStore.setInspectorTab('theory');
    }
    uiStore.setWorkspaceSurface('editor');
    closeOmnibox();
  }

  function handleFilterTag() {
    if (!activeItem?.tag) return;
    libraryStore.clearTagFilters();
    libraryStore.toggleTag(activeItem.tag);
    uiStore.closeTuner();
    uiStore.setWorkspaceSurface('library');
    closeOmnibox();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && uiStore.searchOpen) {
      e.preventDefault();
      closeOmnibox();
    }
  }

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!activeItem) return;
    if (activeItem.scope === 'chords') handleInsertChord();
    else if (activeItem.scope === 'arpeggios') handleOpenArpeggioExplorer();
    else if (activeItem.scope === 'progressions') handleInsertProgression();
    else if (activeItem.scope === 'songs') void handleOpenSong();
    else if (activeItem.scope === 'scales') handleOpenScale();
    else if (activeItem.scope === 'tags') handleFilterTag();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  class={['full-bleed-omnibox', uiStore.searchOpen && 'is-open']}
  inert={!uiStore.searchOpen}
  aria-hidden={!uiStore.searchOpen}
  role="region"
  aria-label="Full-bleed workspace search"
>
  <div class="omnibox-collapse-inner">
  <form class="omnibox-top" onsubmit={handleSubmit}>
    <div class="omnibox-input-wrap">
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <label for="full-bleed-search-input" class="visually-hidden">Search chords, arpeggios, progressions, songs, scales, tags</label>
      <input
        bind:this={inputEl}
        id="full-bleed-search-input"
        type="text"
        class="omnibox-input"
        placeholder="Search chords (Cm7), progressions (minor 251), songs (Stella), scales, or tags…"
        bind:value={query}
      />
    </div>

    <div bind:this={scopesEl} class="omnibox-scopes" role="group" aria-label="Search scopes">
      {#if scopePillReady}
        <span
          class="scope-glide-pill"
          aria-hidden="true"
          style={`width: ${scopePillWidth}px; transform: translateX(${scopePillLeft}px);`}
        ></span>
      {/if}
      {#each SCOPES as sc (sc.id)}
        <button
          type="button"
          class={['scope-chip', scope === sc.id && 'is-active']}
          onclick={() => {
            scope = sc.id;
            voicingStepIdx = 0;
          }}
        >
          {sc.label}
        </button>
      {/each}
    </div>

    <button type="button" class="close-omnibox-btn" onclick={closeOmnibox}>
      Close (Esc)
    </button>
  </form>

  <div class="omnibox-split">
    <div class="omnibox-results" role="listbox" aria-label="Search results">
      {#if visibleItems.length === 0}
        <p class="empty-results">No matches for "{query}"</p>
      {:else}
        {#each visibleItems as item (item.id)}
          <button
            type="button"
            role="option"
            aria-selected={activeItem?.id === item.id}
            class={['result-row', activeItem?.id === item.id && 'is-active']}
            onclick={() => selectItem(item)}
          >
            <span class="result-scope-tag">{item.scope}</span>
            <span class="result-main">
              <strong class="result-title">{item.title}</strong>
              <span class="result-meta">{item.meta}</span>
            </span>
          </button>
        {/each}
      {/if}
    </div>

    <div class="omnibox-preview">
      {#if activeItem?.scope === 'chords' && activeVoicing}
        <div class="preview-card">
          <div class="preview-head">
            <strong class="preview-title">{activeItem.title}</strong>
            <div class="voicing-stepper">
              <button
                type="button"
                aria-label="Previous voicing"
                onclick={() => (voicingStepIdx -= 1)}
              >
                ‹
              </button>
              <span class="tabular-nums">{activeVoicing.index + 1}/{activeVoicing.total}</span>
              <button
                type="button"
                aria-label="Next voicing"
                onclick={() => (voicingStepIdx += 1)}
              >
                ›
              </button>
            </div>
          </div>

          <div class="preview-diagram">
            <FretboardSvg
              symbol={activeItem.chordSymbol ?? activeItem.title}
              voicing={activeVoicing.voicing}
              tuning={chartStore.project.settings.tuning}
            />
          </div>

          <div class="preview-foot-meta">
            <span class="mono-text">
              {formatFrets(activeVoicing.voicing.frets, activeVoicing.voicing.baseFret)}
            </span>
            <span>{activeVoicing.voicing.label ?? 'Voicing'}</span>
          </div>

          <div class="preview-actions">
            <button type="button" class="primary-action-btn" onclick={handleInsertChord}>
              + Insert
            </button>
            <button type="button" class="secondary-action-btn" aria-label="Play chord" onclick={handlePlayChord}>
              ▶
            </button>
          </div>
        </div>
      {:else if activeItem?.scope === 'arpeggios' && activeArpeggioPreview}
        <div class="preview-card">
          <div class="preview-head">
            <strong class="preview-title">{activeItem.title}</strong>
            <div class="voicing-stepper">
              <button
                type="button"
                aria-label="Previous CAGED box"
                onclick={() => (arpBoxStep = arpBoxStep === 1 ? 5 : ((arpBoxStep - 1) as 1 | 2 | 3 | 4 | 5))}
              >
                ‹
              </button>
              <span class="tabular-nums">Box {arpBoxStep}/5</span>
              <button
                type="button"
                aria-label="Next CAGED box"
                onclick={() => (arpBoxStep = arpBoxStep === 5 ? 1 : ((arpBoxStep + 1) as 1 | 2 | 3 | 4 | 5))}
              >
                ›
              </button>
            </div>
          </div>

          <div class="info-box">
            <div class="mono-text">{activeArpeggioPreview.notes.join(' · ')}</div>
            <div class="muted-sub">{activeArpeggioPreview.degreeLabels.join(' · ')}</div>
          </div>

          <div class="preview-actions">
            <button type="button" class="primary-action-btn" onclick={handleOpenArpeggioExplorer}>
              Open Explorer
            </button>
            <button type="button" class="secondary-action-btn" aria-label="Play arpeggio" onclick={handlePlayArpeggioPreview}>
              ▶
            </button>
          </div>
        </div>
      {:else if activeItem?.scope === 'progressions' && activeItem.progression}
        <div class="preview-card">
          <strong class="preview-title">{activeItem.progression.title}</strong>
          <p class="muted-sub">{activeItem.progression.category} · {activeItem.progression.roman}</p>
          <div class="info-box">
            <div class="mono-text">| {activeProgressionChords.join(' | ')} |</div>
            <div class="muted-sub">{activeItem.progression.description}</div>
          </div>
          <label class="key-row">
            <span>Key:</span>
            <select bind:value={targetKey}>
              {#each TARGET_KEYS as k (k)}
                <option value={k}>
                  {k === ''
                    ? activeItem.detectedKey
                      ? `Detected (${activeItem.detectedKey}${activeItem.progression.isMinor ? 'm' : ''})`
                      : `Original (${activeItem.progression.defaultKey})`
                    : `${k}${activeItem.progression.isMinor ? 'm' : ''}`}
                </option>
              {/each}
            </select>
          </label>
          <div class="preview-actions">
            <button type="button" class="primary-action-btn" onclick={handleInsertProgression}>
              + Insert
            </button>
            <button type="button" class="secondary-action-btn" onclick={() => void handleOpenProgressionChart()}>
              New Chart
            </button>
            <button
              type="button"
              class="secondary-action-btn"
              aria-label="Play progression preview"
              onclick={handlePlayProgressionPreview}
            >
              ▶
            </button>
          </div>
        </div>
      {:else if activeItem?.scope === 'songs' && activeItem.song}
        <div class="preview-card">
          <strong class="preview-title">{activeItem.song.title}</strong>
          <p class="muted-sub">{activeItem.meta}</p>
          <div class="info-box">
            <div class="muted-sub">{activeItem.song.sections[0]?.label}</div>
            <div class="mono-text">{activeItem.song.sections[0]?.progression}</div>
          </div>
          <label class="key-row">
            <span>Key:</span>
            <select bind:value={targetKey}>
              {#each TARGET_KEYS as k (k)}
                <option value={k}>{k === '' ? 'Original' : k}</option>
              {/each}
            </select>
          </label>
          <button type="button" class="primary-action-btn" onclick={() => void handleOpenSong()}>
            Open Chart
          </button>
        </div>
      {:else if activeItem?.scope === 'scales' && activeItem.scale}
        <div class="preview-card">
          <strong class="preview-title">{activeItem.title}</strong>
          <p class="muted-sub">{activeItem.meta}</p>
          <div class="info-box mono-text">
            {activeItem.scale.intervals.join(' · ')}
          </div>
          <button type="button" class="primary-action-btn" onclick={handleOpenScale}>
            Open in Harmony
          </button>
        </div>
      {:else if activeItem?.scope === 'tags'}
        <div class="preview-card">
          <strong class="preview-title">{activeItem.title}</strong>
          <p class="muted-sub">Filter your saved library charts by this tag.</p>
          <button type="button" class="primary-action-btn" onclick={handleFilterTag}>
            Filter Library
          </button>
        </div>
      {/if}
    </div>
  </div>
  </div>
</div>

<style>
  .full-bleed-omnibox {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    visibility: hidden;
    background-color: var(--surface-panel);
    border-block-end: 0 solid var(--border-subtle);
    pointer-events: none;
    transition:
      grid-template-rows 300ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 240ms cubic-bezier(0.22, 1, 0.36, 1),
      border-block-end-width 220ms ease,
      visibility 300ms step-end;
  }

  .full-bleed-omnibox.is-open {
    grid-template-rows: 1fr;
    opacity: 1;
    visibility: visible;
    border-block-end-width: 1px;
    pointer-events: auto;
    transition:
      grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 260ms cubic-bezier(0.22, 1, 0.36, 1),
      border-block-end-width 220ms ease,
      visibility 0ms step-start;
  }

  .omnibox-collapse-inner {
    min-block-size: 0;
    overflow: hidden;
    transform: translateY(-8px);
    transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .full-bleed-omnibox.is-open .omnibox-collapse-inner {
    transform: translateY(0);
  }

  .omnibox-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-4);
    border-block-end: 1px solid var(--border-subtle);
  }

  .omnibox-input-wrap {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex: 1 1 240px;
    min-inline-size: 200px;
    color: var(--text-muted);
  }

  .omnibox-input {
    inline-size: 100%;
    border: 0;
    background: transparent;
    font-size: var(--text-body);
    color: var(--text-primary);
  }

  .omnibox-input:focus-visible {
    outline: none;
  }

  .omnibox-scopes {
    position: relative;
    display: inline-flex;
    align-items: center;
    padding: 2px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-canvas);
    overflow-x: auto;
  }

  .scope-glide-pill {
    position: absolute;
    inset-block: 2px;
    inset-inline-start: 0;
    z-index: 0;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    background: linear-gradient(
      180deg,
      var(--chrome-top, rgba(255, 255, 255, 0.2)) 0%,
      var(--surface-active) 50%,
      var(--chrome-bot, rgba(0, 0, 0, 0.06)) 100%
    );
    box-shadow: inset 0 1px 0 var(--chrome-top, rgba(255, 255, 255, 0.2));
    transition:
      transform 260ms cubic-bezier(0.34, 1.35, 0.64, 1),
      width 260ms cubic-bezier(0.34, 1.35, 0.64, 1);
    pointer-events: none;
  }

  .scope-chip {
    position: relative;
    z-index: 1;
    min-block-size: 24px;
    padding-inline: 10px;
    border: 0;
    border-radius: var(--radius-pill);
    background: transparent;
    color: var(--text-secondary);
    font-size: var(--text-micro);
    font-weight: 500;
    white-space: nowrap;
    transition: color 140ms ease;
  }

  .scope-chip:hover {
    color: var(--text-primary);
  }

  .scope-chip.is-active {
    color: var(--text-primary);
    font-weight: 600;
  }

  .close-omnibox-btn {
    min-block-size: 26px;
    padding-inline: 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: var(--text-micro);
  }

  .omnibox-split {
    display: grid;
    grid-template-columns: 1fr 270px;
    min-block-size: 0;
  }

  .omnibox-results {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    align-content: start;
    gap: 4px;
    max-block-size: 220px;
    overflow-y: auto;
    padding: var(--space-2) var(--space-4);
    border-inline-end: 1px solid var(--border-subtle);
  }

  .result-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    inline-size: 100%;
    padding: 6px 8px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    text-align: start;
    min-inline-size: 0;
  }

  .result-row:hover {
    background-color: var(--surface-hover);
  }

  .result-row.is-active {
    background-color: var(--surface-active);
    border-color: var(--color-accent);
  }

  .result-scope-tag {
    padding: 1px 6px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    font-size: 0.625rem;
    text-transform: uppercase;
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .result-main {
    display: flex;
    flex-direction: column;
    min-inline-size: 0;
  }

  .result-title {
    font-size: var(--text-meta);
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result-meta {
    font-size: var(--text-micro);
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .omnibox-preview {
    padding: var(--space-3) var(--space-4);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .preview-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .preview-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .preview-title {
    font-size: var(--text-body);
    color: var(--text-primary);
  }

  .voicing-stepper {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
  }

  .voicing-stepper button {
    padding: 2px 7px;
    border: 0;
    background: transparent;
    color: var(--text-secondary);
  }

  .voicing-stepper span {
    padding-inline: 4px;
    color: var(--text-muted);
  }

  .preview-diagram {
    max-inline-size: 132px;
    margin-inline: auto;
  }

  .preview-foot-meta {
    display: flex;
    justify-content: space-between;
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .mono-text {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
  }

  .muted-sub {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .info-box {
    padding: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .key-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .key-row select {
    padding: 2px 6px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
  }

  .preview-actions {
    display: flex;
    gap: 6px;
  }

  .primary-action-btn {
    flex: 1;
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .secondary-action-btn {
    min-inline-size: 34px;
    min-block-size: 30px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-meta);
    font-weight: 600;
    white-space: nowrap;
  }

  .empty-results {
    grid-column: 1 / -1;
    padding: var(--space-4);
    text-align: center;
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .full-bleed-omnibox {
      position: fixed;
      inset: 0;
      z-index: 70;
      display: none;
      block-size: 100dvh;
      border-block-end: 0;
      background-color: var(--surface-panel);
    }

    .full-bleed-omnibox.is-open {
      display: flex;
      flex-direction: column;
    }

    .omnibox-collapse-inner {
      display: flex;
      flex-direction: column;
      block-size: 100%;
      min-block-size: 0;
      padding-block-start: max(10px, env(safe-area-inset-top, 0px));
      padding-block-end: max(10px, env(safe-area-inset-bottom, 0px));
      transform: none;
    }

    .omnibox-top {
      flex-shrink: 0;
      padding: 8px 12px 10px;
      gap: 10px;
    }

    .omnibox-input-wrap {
      flex: 1 1 100%;
      min-block-size: 42px;
      padding: 4px 12px;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-pill);
      background-color: var(--surface-card);
    }

    .omnibox-input {
      font-size: 16px;
    }

    .omnibox-scopes {
      flex: 1;
      max-inline-size: 100%;
      overflow-x: auto;
      flex-wrap: nowrap;
      padding: 3px;
    }

    .scope-chip {
      flex-shrink: 0;
      min-block-size: 32px;
      padding-inline: 12px;
    }

    .close-omnibox-btn {
      min-block-size: 36px;
      padding-inline: 14px;
      border-radius: var(--radius-pill);
    }

    .omnibox-split {
      flex: 1;
      min-block-size: 0;
      display: flex;
      flex-direction: column;
      overflow-y: auto;
      overscroll-behavior: contain;
    }

    .omnibox-results {
      flex: 1 0 auto;
      max-block-size: 44dvh;
      grid-template-columns: 1fr;
      padding: 8px 12px;
      border-inline-end: 0;
      border-block-end: 1px solid var(--border-subtle);
    }

    .result-row {
      min-block-size: 44px;
    }

    .omnibox-preview {
      padding: 12px;
      justify-content: flex-start;
    }

    .primary-action-btn,
    .secondary-action-btn {
      min-block-size: 40px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .full-bleed-omnibox {
      transition: opacity 0.1s ease-out;
    }

    .omnibox-collapse-inner,
    .scope-glide-pill {
      transition: none;
      transform: none;
    }
  }
</style>

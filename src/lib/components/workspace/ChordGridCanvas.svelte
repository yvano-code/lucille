<script lang="ts">
  import { getTuningPreset, lookupChordVoicings } from '../../engine/chordDb';
  import { detectCadences } from '../../engine/harmonyAnalyzer';
  import { audioStore } from '../../stores/audioStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { contextMenuStore, type ContextMenuEntry } from '../../stores/contextMenuStore.svelte';
  import { libraryStore } from '../../stores/libraryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { ChartSection, VoiceLeadingMode } from '../../types/schema';
  import MultiViewContainer from '../multiview/MultiViewContainer.svelte';
  import ChordCard from './ChordCard.svelte';
  import ChordViewWorkspace from './ChordViewWorkspace.svelte';

  const activeTuningPreset = $derived(getTuningPreset(chartStore.project.settings.tuningPreset));
  const showChords = $derived(uiStore.activeView === 'chords' || uiStore.activeView === 'combined_3in1');
  const detectedCadences = $derived(detectCadences(chartStore.allChords));
  const diatonicChips = $derived(chartStore.getDiatonicChordsForCurrentKey());

  const activeProjectMeta = $derived(
    libraryStore.projects.find((p) => p.id === chartStore.project.meta.id)
  );
  const activeFolderName = $derived(
    libraryStore.folders.find((f) => f.id === activeProjectMeta?.folderId)?.name ?? null
  );

  const continueProjects = $derived(
    libraryStore.recentProjects
      .filter((p) => p.id !== chartStore.project.meta.id)
      .slice(0, 4)
  );

  function getFolderName(folderId: string | null): string | null {
    if (!folderId) return null;
    return libraryStore.folders.find((f) => f.id === folderId)?.name ?? null;
  }

  let draggedCard = $state<{
    sectionId: string;
    chordId: string;
    symbol: string;
    clientX: number;
    clientY: number;
  } | null>(null);
  let dragTargetChordId = $state<string | null>(null);
  let dragTargetSectionId = $state<string | null>(null);

  let composerSectionId = $state<string | null>(null);
  let composerInsertAt = $state<number | undefined>(undefined);
  let chordDraft = $state('');
  let composerInputEl: HTMLInputElement | undefined = $state();

  let editingSectionId = $state<string | null>(null);
  let sectionTitleDraft = $state('');
  let sectionTitleInputEl: HTMLInputElement | undefined = $state();

  const parsedDraftSymbols = $derived(
    chordDraft
      .split(/[\s,|]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  );

  const firstDraftVoicingCount = $derived.by(() => {
    const first = parsedDraftSymbols[0];
    if (!first) return 0;
    return lookupChordVoicings(first).filter((v) => v.label !== 'Custom').length;
  });

  $effect(() => {
    const req = uiStore.inlineComposerRequest;
    if (!req) return;
    composerSectionId = req.sectionId || chartStore.project.sections[0]?.id || null;
    composerInsertAt = req.insertAt;
    chordDraft = '';
    uiStore.clearAddChordRequest();
    queueMicrotask(() => {
      composerInputEl?.focus();
    });
  });

  function openComposer(sectionId: string, insertAt?: number) {
    composerSectionId = sectionId;
    composerInsertAt = insertAt;
    chordDraft = '';
    queueMicrotask(() => {
      composerInputEl?.focus();
    });
  }

  function closeComposer() {
    composerSectionId = null;
    composerInsertAt = undefined;
    chordDraft = '';
  }

  function commitChordDraft(keepOpen = true) {
    if (parsedDraftSymbols.length === 0) return;
    const targetSecId = composerSectionId ?? chartStore.project.sections[0]?.id ?? 'sec-main';
    let cursor = composerInsertAt;
    let lastAddedId: string | null = null;
    for (const sym of parsedDraftSymbols) {
      const added = chartStore.addChordToSection(targetSecId, sym, {
        insertAt: cursor
      });
      if (added) {
        lastAddedId = added.id;
        if (cursor !== undefined) cursor += 1;
      }
    }
    if (lastAddedId) {
      const card = chartStore.allChords.find((c) => c.id === lastAddedId);
      if (card) {
        audioStore.triggerPreviewChord(card.id, card.voicing, chartStore.project.settings.tuning);
      }
    }
    chordDraft = '';
    if (cursor !== undefined) composerInsertAt = cursor;
    if (!keepOpen) {
      closeComposer();
    } else {
      queueMicrotask(() => composerInputEl?.focus());
    }
  }

  function handleQuickPickChord(sectionId: string, symbol: string) {
    const added = chartStore.addChordToSection(sectionId, symbol, {
      insertAt: composerSectionId === sectionId ? composerInsertAt : undefined
    });
    if (added) {
      if (composerSectionId === sectionId && composerInsertAt !== undefined) {
        composerInsertAt += 1;
      }
      audioStore.triggerPreviewChord(added.id, added.voicing, chartStore.project.settings.tuning);
    }
    queueMicrotask(() => composerInputEl?.focus());
  }

  function startRenameSection(sec: ChartSection) {
    editingSectionId = sec.id;
    sectionTitleDraft = sec.label;
    queueMicrotask(() => {
      sectionTitleInputEl?.focus();
      sectionTitleInputEl?.select();
    });
  }

  function commitRenameSection() {
    if (!editingSectionId) return;
    const id = editingSectionId;
    const label = sectionTitleDraft.trim();
    editingSectionId = null;
    if (label) {
      chartStore.renameSection(id, label);
    }
  }

  function handleAddNewSection() {
    const created = chartStore.addSection();
    openComposer(created.id);
  }

  function handlePointerDragStart(
    sectionId: string,
    chordId: string,
    symbol: string,
    clientX: number,
    clientY: number
  ) {
    draggedCard = { sectionId, chordId, symbol, clientX, clientY };
    dragTargetChordId = null;
    dragTargetSectionId = sectionId;
  }

  function handlePointerDragMove(clientX: number, clientY: number) {
    if (!draggedCard) return;
    draggedCard = { ...draggedCard, clientX, clientY };
    if (typeof document === 'undefined') return;

    const hitEl = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    const cardEl = hitEl?.closest<HTMLElement>('[data-chord-id]');
    if (cardEl) {
      const targetId = cardEl.dataset.chordId ?? null;
      const targetSec = cardEl.dataset.sectionId ?? null;
      if (targetId && targetId !== draggedCard.chordId) {
        dragTargetChordId = targetId;
        dragTargetSectionId = targetSec;
        return;
      }
      dragTargetChordId = null;
      dragTargetSectionId = targetSec;
      return;
    }

    const secEl = hitEl?.closest<HTMLElement>('[data-section-id]');
    if (secEl) {
      dragTargetChordId = null;
      dragTargetSectionId = secEl.dataset.sectionId ?? null;
    } else {
      dragTargetChordId = null;
      dragTargetSectionId = null;
    }
  }

  function handlePointerDragEnd() {
    if (draggedCard) {
      if (dragTargetChordId && dragTargetChordId !== draggedCard.chordId) {
        chartStore.reorderChordAny(draggedCard.chordId, dragTargetChordId);
      } else if (dragTargetSectionId && dragTargetSectionId !== draggedCard.sectionId) {
        chartStore.moveChordToSection(draggedCard.chordId, dragTargetSectionId);
      }
    }
    draggedCard = null;
    dragTargetChordId = null;
    dragTargetSectionId = null;
  }

  function handleDensityChange(e: Event) {
    const target = e.currentTarget as HTMLInputElement;
    chartStore.setGridColumns(Number(target.value));
  }

  function handleVoiceLeadingChange(e: Event) {
    const target = e.currentTarget as HTMLSelectElement;
    chartStore.setVoiceLeadingMode(target.value as VoiceLeadingMode);
  }

  function openSectionContextMenu(e: MouseEvent, sec: ChartSection, secIdx: number) {
    const items: ContextMenuEntry[] = [
      {
        id: 'sec-add-chord',
        label: `Add Chord to "${sec.label}"…`,
        onSelect: () => openComposer(sec.id)
      },
      {
        id: 'sec-rename',
        label: 'Rename Section…',
        onSelect: () => startRenameSection(sec)
      },
      {
        id: 'sec-dup',
        label: 'Duplicate Section',
        onSelect: () => chartStore.duplicateSection(sec.id)
      },
      { type: 'divider' },
      { type: 'label', label: 'Quick Progression Starter' },
      {
        id: 'sec-251',
        label: `Insert ii–V–I–IV (${chartStore.project.meta.key})`,
        onSelect: () => chartStore.insertStarterProgression(sec.id, '251')
      },
      {
        id: 'sec-minor-251',
        label: `Insert Minor ii–V–i (${chartStore.project.meta.key})`,
        onSelect: () => chartStore.insertStarterProgression(sec.id, 'minor251')
      },
      {
        id: 'sec-turn',
        label: `Insert I–vi–ii–V Turnaround`,
        onSelect: () => chartStore.insertStarterProgression(sec.id, 'turnaround')
      },
      {
        id: 'sec-blues',
        label: 'Insert 12-Bar Blues',
        onSelect: () => chartStore.insertStarterProgression(sec.id, 'blues12')
      },
      { type: 'divider' },
      {
        id: 'sec-up',
        label: 'Move Section Up',
        disabled: secIdx <= 0,
        onSelect: () => chartStore.moveSection(sec.id, -1)
      },
      {
        id: 'sec-down',
        label: 'Move Section Down',
        disabled: secIdx >= chartStore.project.sections.length - 1,
        onSelect: () => chartStore.moveSection(sec.id, 1)
      },
      { type: 'divider' },
      {
        id: 'sec-clear',
        label: 'Clear Chords in Section',
        disabled: sec.chords.length === 0,
        onSelect: () => chartStore.clearSection(sec.id)
      },
      {
        id: 'sec-remove',
        label: 'Delete Section',
        danger: true,
        disabled: chartStore.project.sections.length <= 1,
        onSelect: () => chartStore.removeSection(sec.id)
      }
    ];
    contextMenuStore.openFromEvent(e, items, `Section · ${sec.label}`);
  }

  function handleCanvasContextMenu(e: MouseEvent) {
    const firstSecId = chartStore.project.sections[0]?.id ?? 'sec-main';
    const items: ContextMenuEntry[] = [
      {
        id: 'ctx-add-chord',
        label: '+ Add Chord…',
        onSelect: () => openComposer(firstSecId)
      },
      {
        id: 'ctx-new-section',
        label: '+ Add New Section',
        onSelect: handleAddNewSection
      },
      {
        id: 'ctx-search',
        label: 'Search Chords, Arpeggios & Songs…',
        shortcut: '⌘K',
        onSelect: () => uiStore.openSearch()
      },
      {
        id: 'ctx-parser',
        label: 'Paste / Import Chord Transcript…',
        onSelect: () => uiStore.setInspectorTab('parser')
      },
      { type: 'divider' },
      { type: 'label', label: 'Notation & Layout' },
      {
        id: 'ctx-view-chords',
        label: 'Chords Only',
        checked: uiStore.activeView === 'chords',
        onSelect: () => uiStore.setActiveView('chords')
      },
      {
        id: 'ctx-view-staff',
        label: 'Standard Staff',
        checked: uiStore.activeView === 'staff',
        onSelect: () => uiStore.setActiveView('staff')
      },
      {
        id: 'ctx-view-tab',
        label: 'Guitar TAB',
        checked: uiStore.activeView === 'tab',
        onSelect: () => uiStore.setActiveView('tab')
      },
      {
        id: 'ctx-view-3in1',
        label: '3-in-1 (Chords + Staff + TAB)',
        checked: uiStore.activeView === 'combined_3in1',
        onSelect: () => uiStore.setActiveView('combined_3in1')
      },
      {
        id: 'ctx-view-chord-view',
        label: 'Viewer (1–2 Chords Spotlight)',
        checked: uiStore.activeView === 'chord_view',
        onSelect: () => uiStore.setActiveView('chord_view')
      },
      { type: 'divider' },
      { type: 'label', label: 'Project' },
      {
        id: 'ctx-new-project',
        label: 'New Project…',
        onSelect: () => uiStore.openNewProjectModal()
      },
      {
        id: 'ctx-edit-project',
        label: 'Project Details, Key & Tags…',
        onSelect: () => uiStore.openEditProjectModal()
      },
      {
        id: 'ctx-library',
        label: 'Open Projects Library',
        onSelect: () => uiStore.setWorkspaceSurface('library')
      },
      { type: 'divider' },
      {
        id: 'ctx-undo',
        label: 'Undo',
        shortcut: '⌘Z',
        disabled: !chartStore.canUndo,
        onSelect: () => chartStore.undo()
      },
      {
        id: 'ctx-redo',
        label: 'Redo',
        shortcut: '⇧⌘Z',
        disabled: !chartStore.canRedo,
        onSelect: () => chartStore.redo()
      }
    ];
    contextMenuStore.openFromEvent(e, items, chartStore.project.meta.title);
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="canvas-root" oncontextmenu={handleCanvasContextMenu}>
  {#if uiStore.activeView === 'chord_view'}
    <ChordViewWorkspace />
  {:else}
  <header class="chart-header">
    <div class="chart-title-block">
      <div class="title-row">
        <button
          type="button"
          class="chart-title-btn"
          title="Click to edit project name, key, folder & tags"
          onclick={() => uiStore.openEditProjectModal()}
        >
          <h1 class="chart-title">{chartStore.project.meta.title}</h1>
        </button>

        {#if activeFolderName}
          <span class="folder-badge">{activeFolderName}</span>
        {/if}

        <button
          type="button"
          class="subtle-toggle edit-meta-btn"
          onclick={() => uiStore.openEditProjectModal()}
        >
          Project Info
        </button>
      </div>

      <div class="chart-meta-row">
        <span>{chartStore.project.meta.artist}</span>
        <span aria-hidden="true">·</span>
        <span>Key: <strong>{chartStore.project.meta.key}</strong></span>
        <span aria-hidden="true">·</span>
        <span>{chartStore.project.meta.timeSignature}</span>
        <span aria-hidden="true">·</span>
        <span>{activeTuningPreset.shortLabel}</span>
        {#if activeProjectMeta && activeProjectMeta.tags.length > 0}
          <span aria-hidden="true">·</span>
          <span class="meta-tags">
            {activeProjectMeta.tags.map((t) => `#${t}`).join(' ')}
          </span>
        {/if}
      </div>
    </div>

    <div class="chart-controls">
      <div class="authoring-btns" role="group" aria-label="Chart authoring actions">
        <button
          type="button"
          class="accent-pill-btn"
          onclick={() => openComposer(chartStore.project.sections[0]?.id ?? 'sec-main')}
        >
          + Chord
        </button>

        <button
          type="button"
          class="subtle-toggle secondary-action-btn"
          onclick={handleAddNewSection}
        >
          + Section
        </button>

        {#if uiStore.activeView === 'chords'}
          <button
            type="button"
            class="subtle-toggle secondary-action-btn"
            title="Show Standard Staff & TAB above chord diagrams"
            onclick={() => uiStore.setActiveView('combined_3in1')}
          >
            + Staff / TAB
          </button>
        {/if}

        <button
          type="button"
          class={['subtle-toggle', uiStore.fingerstyleEnabled && 'is-active']}
          aria-pressed={uiStore.fingerstyleEnabled}
          title="Toggle fingerstyle melody notation in Staff & TAB"
          onclick={() => {
            const next = !uiStore.fingerstyleEnabled;
            uiStore.setFingerstyleEnabled(next);
            if (next && uiStore.activeView === 'chords') {
              uiStore.setActiveView('combined_3in1');
            }
          }}
        >
          ♪ Fingerstyle
        </button>
      </div>

      <div class="history-btns" role="group" aria-label="Undo and Redo">
        <button
          type="button"
          class="subtle-toggle"
          aria-label="Undo last edit"
          disabled={!chartStore.canUndo}
          onclick={() => chartStore.undo()}
        >
          ↶
        </button>
        <button
          type="button"
          class="subtle-toggle"
          aria-label="Redo edit"
          disabled={!chartStore.canRedo}
          onclick={() => chartStore.redo()}
        >
          ↷
        </button>
      </div>

      <div class="vl-select-wrap">
        <label for="vl-mode-select" class="vl-label">Position</label>
        <select
          id="vl-mode-select"
          class="vl-select"
          value={chartStore.project.settings.voiceLeadingMode}
          onchange={handleVoiceLeadingChange}
        >
          <option value="auto">Auto Voice-Lead</option>
          <option value="open">Open / Low</option>
          <option value="mid">Mid Neck (3–7)</option>
          <option value="upper">Upper Neck (7–12)</option>
        </select>
      </div>

      <button
        type="button"
        class={['subtle-toggle', uiStore.showRomanNumerals && 'is-active']}
        aria-pressed={uiStore.showRomanNumerals}
        onclick={() => uiStore.toggleRomanNumerals()}
      >
        Roman Numerals
      </button>

      <div class="cols-control">
        <label for="grid-cols-range" class="cols-label tabular-nums">
          {chartStore.project.settings.gridColumns} cols
        </label>
        <input
          id="grid-cols-range"
          type="range"
          min="2"
          max="6"
          step="1"
          value={chartStore.project.settings.gridColumns}
          oninput={handleDensityChange}
        />
      </div>
    </div>
  </header>

  {#if detectedCadences.length > 0 && uiStore.showRomanNumerals}
    <div class="cadence-strip" aria-label="Detected harmonic cadences">
      {#each detectedCadences as cad, idx (`${cad.type}-${idx}`)}
        <span class="cadence-pill">{cad.label}: {cad.symbols.join(' → ')}</span>
      {/each}
    </div>
  {/if}

  {#if !showChords && composerSectionId !== null}
    <div class="floating-composer-bar">
      <form
        class="inline-composer-form"
        onsubmit={(e) => {
          e.preventDefault();
          commitChordDraft(true);
        }}
      >
        <input
          bind:this={composerInputEl}
          type="text"
          class="composer-input"
          placeholder="Type chord(s), e.g. Cm7 F7 Bbmaj7…"
          bind:value={chordDraft}
          onkeydown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              closeComposer();
            }
          }}
        />
        <button type="submit" class="accent-pill-btn" disabled={parsedDraftSymbols.length === 0}>
          Add
        </button>
        <button type="button" class="subtle-toggle" onclick={() => uiStore.openSearch()}>
          ⌘K Search
        </button>
        <button type="button" class="subtle-toggle" onclick={closeComposer}>Done</button>
      </form>
      <div class="diatonic-quick-row">
        {#each diatonicChips as chip (chip.symbol)}
          <button
            type="button"
            class="diatonic-chip"
            onclick={() =>
              handleQuickPickChord(
                composerSectionId ?? chartStore.project.sections[0]?.id ?? 'sec-main',
                chip.symbol
              )
            }
          >
            <span>{chip.symbol}</span>
            <span class="chip-roman">{chip.roman}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  <MultiViewContainer />

  {#if chartStore.totalChords === 0}
    <section class="empty-starter-grid" aria-label="Get started or continue a project">
      <div class="starter-card">
        <div class="starter-head">
          <h2 class="starter-title">Start Writing · {chartStore.project.meta.key}</h2>
          <p class="starter-sub">
            Add chords directly, insert a classic progression, or open Staff &amp; TAB notation. Right-click anywhere for more options.
          </p>
        </div>

        <form
          class="starter-quick-form"
          onsubmit={(e) => {
            e.preventDefault();
            const secId = chartStore.project.sections[0]?.id ?? 'sec-main';
            composerSectionId = secId;
            commitChordDraft(false);
          }}
        >
          <input
            type="text"
            class="composer-input"
            aria-label="Enter one or more chords"
            placeholder="Type chord(s) e.g. Dm7 G7 Cmaj7 or F#m7b5…"
            bind:value={chordDraft}
          />
          <button type="submit" class="accent-pill-btn" disabled={parsedDraftSymbols.length === 0}>
            + Add Chord
          </button>
        </form>

        <div class="starter-group">
          <span class="starter-label">Diatonic Chords in {chartStore.project.meta.key}</span>
          <div class="diatonic-quick-row">
            {#each diatonicChips as chip (chip.symbol)}
              <button
                type="button"
                class="diatonic-chip"
                onclick={() =>
                  handleQuickPickChord(chartStore.project.sections[0]?.id ?? 'sec-main', chip.symbol)
                }
              >
                <span>{chip.symbol}</span>
                <span class="chip-roman">{chip.roman}</span>
              </button>
            {/each}
          </div>
        </div>

        <div class="starter-group">
          <span class="starter-label">Quick Progressions &amp; Tools</span>
          <div class="starter-actions-row">
            <button
              type="button"
              class="subtle-toggle secondary-action-btn"
              onclick={() =>
                chartStore.insertStarterProgression(
                  chartStore.project.sections[0]?.id ?? 'sec-main',
                  '251'
                )
              }
            >
              ii–V–I–IV
            </button>
            <button
              type="button"
              class="subtle-toggle secondary-action-btn"
              onclick={() =>
                chartStore.insertStarterProgression(
                  chartStore.project.sections[0]?.id ?? 'sec-main',
                  'minor251'
                )
              }
            >
              Minor ii–V–i
            </button>
            <button
              type="button"
              class="subtle-toggle secondary-action-btn"
              onclick={() =>
                chartStore.insertStarterProgression(
                  chartStore.project.sections[0]?.id ?? 'sec-main',
                  'turnaround'
                )
              }
            >
              I–vi–ii–V
            </button>
            <button
              type="button"
              class="subtle-toggle secondary-action-btn"
              onclick={() =>
                chartStore.insertStarterProgression(
                  chartStore.project.sections[0]?.id ?? 'sec-main',
                  'blues12'
                )
              }
            >
              12-Bar Blues
            </button>
            <button
              type="button"
              class="subtle-toggle secondary-action-btn"
              onclick={() => uiStore.setActiveView('combined_3in1')}
            >
              Show Staff &amp; TAB
            </button>
            <button
              type="button"
              class="subtle-toggle secondary-action-btn"
              onclick={() => uiStore.setInspectorTab('parser')}
            >
              Paste Transcript
            </button>
            <button
              type="button"
              class="subtle-toggle secondary-action-btn"
              onclick={() => uiStore.openSearch()}
            >
              Browse Catalog (⌘K)
            </button>
          </div>
        </div>
      </div>

      <div class="starter-card">
        <div class="starter-head-row">
          <div>
            <h2 class="starter-title">Continue Where You Left Off</h2>
            <p class="starter-sub">Jump back into your recent or pinned projects, or start a new one.</p>
          </div>
          <button
            type="button"
            class="accent-pill-btn"
            onclick={() => uiStore.openNewProjectModal()}
          >
            + New Project
          </button>
        </div>

        {#if continueProjects.length > 0}
          <div class="recent-projects-list">
            {#each continueProjects as proj (proj.id)}
              <button
                type="button"
                class="recent-project-row"
                onclick={async () => {
                  await chartStore.loadProjectById(proj.id);
                  uiStore.setWorkspaceSurface('editor');
                }}
              >
                <div class="recent-main">
                  <span class="recent-title">
                    {#if proj.pinned}★ {/if}{proj.title}
                  </span>
                  <span class="recent-meta">
                    {proj.artist ?? 'Original'} · {proj.key ?? 'C major'} · {proj.bpm ?? 120} BPM · {proj.chordCount} chords
                  </span>
                </div>
                <div class="recent-right">
                  {#if getFolderName(proj.folderId)}
                    <span class="folder-badge">{getFolderName(proj.folderId)}</span>
                  {/if}
                  <span class="resume-label">Resume →</span>
                </div>
              </button>
            {/each}
          </div>
        {/if}

        <div class="continue-footer">
          <button
            type="button"
            class="subtle-toggle secondary-action-btn"
            onclick={() => uiStore.setWorkspaceSurface('library')}
          >
            Open All Projects &amp; Folders
          </button>
        </div>
      </div>
    </section>
  {/if}

  {#if showChords}
    <div class="sections-stack">
      {#each chartStore.project.sections as section, secIdx (section.id)}
        <section
          class={[
            'chart-section',
            draggedCard &&
              dragTargetSectionId === section.id &&
              dragTargetSectionId !== draggedCard.sectionId &&
              !dragTargetChordId &&
              'is-drop-section'
          ]}
          data-section-id={section.id}
          aria-labelledby={`heading-${section.id}`}
        >
          <div
            class="section-divider"
            oncontextmenu={(e) => openSectionContextMenu(e, section, secIdx)}
          >
            <div class="section-title-left">
              {#if editingSectionId === section.id}
                <form
                  class="section-rename-form"
                  onsubmit={(e) => {
                    e.preventDefault();
                    commitRenameSection();
                  }}
                >
                  <input
                    bind:this={sectionTitleInputEl}
                    type="text"
                    class="section-rename-input"
                    aria-label="Section name"
                    bind:value={sectionTitleDraft}
                    onblur={commitRenameSection}
                    onkeydown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation();
                        editingSectionId = null;
                      }
                    }}
                  />
                </form>
              {:else}
                <h2
                  id={`heading-${section.id}`}
                  class="section-title"
                  title="Double-click to rename, right-click for section menu"
                  ondblclick={() => startRenameSection(section)}
                >
                  {section.label}
                </h2>
              {/if}
              <span class="section-count tabular-nums">{section.chords.length} chords</span>
            </div>

            <div class="section-actions">
              <button
                type="button"
                class="sec-mini-btn"
                onclick={() => openComposer(section.id)}
              >
                + Chord
              </button>
              <button
                type="button"
                class="sec-mini-btn"
                onclick={() => startRenameSection(section)}
              >
                Rename
              </button>
              <button
                type="button"
                class="sec-mini-btn"
                aria-label={`More actions for ${section.label}`}
                onclick={(e) => openSectionContextMenu(e, section, secIdx)}
              >
                ⋯
              </button>
            </div>
          </div>

          <div
            class="chord-grid"
            style:--grid-cols={chartStore.project.settings.gridColumns}
          >
            {#each section.chords as chord (chord.id)}
              <ChordCard
                {chord}
                sectionId={section.id}
                tuning={chartStore.project.settings.tuning}
                isDragSource={draggedCard?.chordId === chord.id}
                isDragTarget={dragTargetChordId === chord.id}
                onPointerDragStart={handlePointerDragStart}
                onPointerDragMove={handlePointerDragMove}
                onPointerDragEnd={handlePointerDragEnd}
              />
            {/each}

            {#if composerSectionId === section.id}
              <div class="add-chord-slot is-editing">
                <div class="slot-header">
                  <span class="slot-title">
                    {composerInsertAt !== undefined
                      ? `Insert at bar ${composerInsertAt + 1}`
                      : `Add to ${section.label}`}
                  </span>
                  <button
                    type="button"
                    class="slot-close"
                    aria-label="Close chord composer"
                    onclick={closeComposer}
                  >
                    ×
                  </button>
                </div>

                <form
                  class="slot-form"
                  onsubmit={(e) => {
                    e.preventDefault();
                    commitChordDraft(true);
                  }}
                >
                  <input
                    bind:this={composerInputEl}
                    type="text"
                    class="composer-input"
                    aria-label="Chord symbol"
                    placeholder="e.g. Cm7, F7alt, D/F#…"
                    bind:value={chordDraft}
                    onkeydown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation();
                        closeComposer();
                      }
                    }}
                  />
                  <div class="slot-status-row">
                    {#if parsedDraftSymbols.length > 1}
                      <span class="slot-hint">{parsedDraftSymbols.length} chords ready</span>
                    {:else if parsedDraftSymbols.length === 1}
                      <span class="slot-hint">
                        {firstDraftVoicingCount > 0
                          ? `${firstDraftVoicingCount} voicings found`
                          : 'Custom chord symbol'}
                      </span>
                    {:else}
                      <span class="slot-hint">Space-separate multiple chords</span>
                    {/if}
                    <button
                      type="submit"
                      class="accent-pill-btn"
                      disabled={parsedDraftSymbols.length === 0}
                    >
                      Add
                    </button>
                  </div>
                </form>

                <div class="slot-chips">
                  {#each diatonicChips as chip (chip.symbol)}
                    <button
                      type="button"
                      class="diatonic-chip"
                      onclick={() => handleQuickPickChord(section.id, chip.symbol)}
                    >
                      <span>{chip.symbol}</span>
                      <span class="chip-roman">{chip.roman}</span>
                    </button>
                  {/each}
                </div>

                <button
                  type="button"
                  class="slot-omnibox-link"
                  onclick={() => uiStore.openSearch()}
                >
                  Browse Voicings &amp; Arpeggios (⌘K) →
                </button>
              </div>
            {:else}
              <button
                type="button"
                class="add-chord-slot is-idle"
                onclick={() => openComposer(section.id)}
                oncontextmenu={(e) => openSectionContextMenu(e, section, secIdx)}
              >
                <span class="slot-plus" aria-hidden="true">+</span>
                <span class="slot-idle-label">Add Chord</span>
                <span class="slot-idle-sub">Type symbol, quick-pick, or ⌘K</span>
              </button>
            {/if}
          </div>
        </section>
      {/each}

      <div class="bottom-add-section-row">
        <button
          type="button"
          class="add-section-banner secondary-action-btn"
          onclick={handleAddNewSection}
        >
          + Add New Section (Verse, Chorus, Bridge…)
        </button>
      </div>
    </div>

    {#if draggedCard}
      <div
        class="drag-ghost-pill"
        aria-hidden="true"
        style={`left: ${draggedCard.clientX}px; top: ${draggedCard.clientY}px;`}
      >
        <span class="drag-ghost-grip">⋮⋮</span>
        <span>{draggedCard.symbol}</span>
      </div>
    {/if}
  {/if}
  {/if}
</div>

<style>
  .canvas-root {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    max-inline-size: 1440px;
    min-block-size: 100%;
    margin-inline: auto;
    padding: var(--space-6) var(--space-8);
  }

  .chart-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-4);
    padding-block-end: var(--space-4);
    border-block-end: 1px solid var(--border-subtle);
  }

  .chart-title-block {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .chart-title-btn {
    padding: 0;
    border: 0;
    background: transparent;
    text-align: start;
  }

  .chart-title-btn:hover .chart-title {
    color: var(--color-accent);
  }

  .chart-title {
    font-size: var(--text-title);
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
    transition: color 120ms ease;
  }

  .folder-badge {
    padding: 2px 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .edit-meta-btn {
    min-block-size: 24px !important;
    padding-inline: 8px !important;
    font-size: var(--text-micro) !important;
  }

  .chart-meta-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-meta);
    color: var(--text-secondary);
  }

  .meta-tags {
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--color-accent);
  }

  .chart-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }

  .authoring-btns,
  .history-btns {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .accent-pill-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
    white-space: nowrap;
  }

  .accent-pill-btn:hover:not(:disabled) {
    filter: brightness(1.06);
  }

  .vl-select-wrap {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }

  .vl-label {
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .vl-select {
    min-block-size: 30px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
    color: var(--text-primary);
  }

  .subtle-toggle {
    min-block-size: 30px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
    color: var(--text-secondary);
    white-space: nowrap;
  }

  .subtle-toggle:hover:not(:disabled) {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .subtle-toggle.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
    font-weight: 600;
  }

  .cols-control {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  .cols-label {
    min-inline-size: 46px;
    font-size: var(--text-meta);
    color: var(--text-muted);
    text-align: end;
  }

  .cols-control input[type='range'] {
    inline-size: 88px;
  }

  .floating-composer-bar,
  .starter-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
  }

  :global(:root[data-glass='true']) :is(.floating-composer-bar, .starter-card, .add-chord-slot.is-editing) {
    background-color: var(--glass-card-bg, var(--surface-card));
    backdrop-filter: blur(16px) saturate(155%);
    -webkit-backdrop-filter: blur(16px) saturate(155%);
  }

  .inline-composer-form,
  .starter-quick-form {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .composer-input {
    flex: 1;
    min-inline-size: 160px;
    min-block-size: 34px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
    color: var(--text-primary);
    font-size: var(--text-meta);
  }

  .composer-input:focus {
    outline: none;
    border-color: var(--color-accent);
  }

  .diatonic-quick-row,
  .slot-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .diatonic-chip {
    display: inline-flex;
    align-items: baseline;
    gap: 5px;
    min-block-size: 26px;
    padding: 2px 9px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-primary);
  }

  .diatonic-chip:hover {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
  }

  .chip-roman {
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--text-muted);
  }

  .empty-starter-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .starter-head {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .starter-head-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .starter-title {
    font-size: var(--text-section);
    font-weight: 700;
    color: var(--text-primary);
  }

  .starter-sub {
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .starter-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .starter-label {
    font-size: var(--text-micro);
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .starter-actions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .recent-projects-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .recent-project-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: 9px 12px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
    text-align: start;
  }

  .recent-project-row:hover {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
  }

  .recent-main {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-inline-size: 0;
  }

  .recent-title {
    font-size: var(--text-meta);
    font-weight: 700;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .recent-meta {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .recent-right {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    flex-shrink: 0;
  }

  .resume-label {
    font-size: var(--text-micro);
    font-weight: 700;
    color: var(--color-accent);
  }

  .continue-footer {
    margin-block-start: auto;
    display: flex;
    justify-content: flex-end;
  }

  .sections-stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
  }

  .chart-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    border-radius: var(--radius-md);
  }

  .chart-section.is-drop-section {
    outline: 2px dashed var(--color-accent);
    outline-offset: 6px;
  }

  .section-divider {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .section-title-left {
    display: flex;
    align-items: baseline;
    gap: var(--space-3);
  }

  .section-title {
    font-size: var(--text-section);
    font-weight: 600;
    color: var(--text-secondary);
    cursor: text;
  }

  .section-rename-input {
    min-block-size: 28px;
    padding-inline: 8px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
    font-size: var(--text-section);
    font-weight: 600;
    color: var(--text-primary);
  }

  .section-count {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .section-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .sec-mini-btn {
    min-block-size: 24px;
    padding: 0 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .sec-mini-btn:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .chord-grid {
    display: grid;
    grid-template-columns: repeat(var(--grid-cols, 4), minmax(0, 1fr));
    gap: var(--space-4);
  }

  .add-chord-slot {
    display: flex;
    flex-direction: column;
    border-radius: var(--radius-md);
    min-block-size: 214px;
    padding: var(--space-4);
  }

  .add-chord-slot.is-idle {
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 1.5px dashed var(--border-strong);
    background-color: transparent;
    color: var(--text-secondary);
    text-align: center;
    transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease;
  }

  .add-chord-slot.is-idle:hover {
    border-color: var(--color-accent);
    background-color: var(--surface-card);
    color: var(--text-primary);
  }

  .slot-plus {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 34px;
    block-size: 34px;
    border-radius: 50%;
    border: 1px solid var(--border-strong);
    background-color: var(--surface-panel);
    font-size: 1.25rem;
    line-height: 1;
    color: var(--color-accent);
  }

  .slot-idle-label {
    font-size: var(--text-body);
    font-weight: 700;
  }

  .slot-idle-sub {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .add-chord-slot.is-editing {
    gap: var(--space-2);
    border: 1px solid var(--color-accent);
    background-color: var(--surface-card);
  }

  .slot-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .slot-title {
    font-size: var(--text-micro);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--color-accent);
  }

  .slot-close {
    min-inline-size: 24px;
    min-block-size: 24px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-muted);
    font-size: 1.1rem;
    line-height: 1;
  }

  .slot-form {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .slot-status-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .slot-hint {
    font-size: 11px;
    color: var(--text-muted);
  }

  .slot-omnibox-link {
    margin-block-start: auto;
    padding: 0;
    border: 0;
    background: transparent;
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--color-accent);
    text-align: start;
  }

  .bottom-add-section-row {
    display: flex;
    justify-content: flex-start;
  }

  .add-section-banner {
    min-block-size: 34px;
    padding-inline: var(--space-4);
    border: 1px dashed var(--border-strong);
    border-radius: var(--radius-sm);
    font-size: var(--text-meta);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .cadence-strip {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .cadence-pill {
    padding: 3px 10px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .drag-ghost-pill {
    position: fixed;
    z-index: 95;
    transform: translate(-50%, -125%);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 14px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-pill);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    font-size: 0.95rem;
    font-weight: 700;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
    pointer-events: none;
  }

  .drag-ghost-grip {
    color: var(--color-accent);
    letter-spacing: -1px;
  }

  @media (max-width: 1023px) {
    .canvas-root {
      padding: var(--space-5) var(--space-4);
    }

    .empty-starter-grid {
      grid-template-columns: 1fr;
    }

    .chord-grid {
      grid-template-columns: repeat(min(var(--grid-cols, 3), 3), minmax(0, 1fr));
    }
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .canvas-root {
      padding: 10px 12px 20px;
      gap: 14px;
    }

    .chart-header {
      gap: 10px;
      padding-block-end: 10px;
    }

    .chart-controls {
      inline-size: 100%;
      gap: 6px;
    }

    .accent-pill-btn,
    .subtle-toggle,
    .vl-select {
      min-block-size: 36px;
    }

    .vl-select {
      font-size: 16px;
    }

    .cols-control {
      display: none;
    }

    .chord-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .add-chord-slot {
      min-block-size: 158px;
      padding: var(--space-3);
    }

    .composer-input {
      font-size: 16px;
      min-block-size: 40px;
    }

    .diatonic-chip {
      min-block-size: 34px;
      padding-inline: 10px;
    }
  }

  @media (min-width: 560px) and (max-width: 960px) and (max-height: 540px) and (pointer: coarse) {
    .chord-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media print {
    .canvas-root {
      padding: 0;
    }

    .chart-controls,
    .section-actions,
    .add-chord-slot,
    .bottom-add-section-row,
    .empty-starter-grid {
      display: none !important;
    }
  }
</style>

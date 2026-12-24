<script lang="ts">
  import { TUNING_PRESETS } from '../../engine/chordDb';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { libraryStore } from '../../stores/libraryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { TuningPresetId, WorkspaceViewMode } from '../../types/schema';

  const KEY_OPTIONS = [
    'C major', 'Db major', 'D major', 'Eb major', 'E major', 'F major',
    'F# major', 'G major', 'Ab major', 'A major', 'Bb major', 'B major',
    'C minor', 'C# minor', 'D minor', 'Eb minor', 'E minor', 'F minor',
    'F# minor', 'G minor', 'G# minor', 'A minor', 'Bb minor', 'B minor'
  ];

  const TIME_SIGNATURES = ['4/4', '3/4', '6/8', '12/8', '2/4', '5/4'];

  const TEMPLATES: {
    id: 'blank' | '251' | 'minor251' | 'turnaround' | 'blues12';
    label: string;
    hint: string;
  }[] = [
    { id: 'blank', label: 'Blank Canvas', hint: 'Empty sheet, write chord-by-chord' },
    { id: '251', label: 'ii–V–I–IV', hint: '4-bar major jazz cadence in key' },
    { id: 'minor251', label: 'Minor ii–V–i', hint: 'iiø7–V7b9–i minor jazz cadence' },
    { id: 'turnaround', label: 'I–vi–ii–V', hint: 'Classic turnaround progression' },
    { id: 'blues12', label: '12-Bar Blues', hint: 'Standard 12-measure blues form' }
  ];

  const VIEWS: { id: WorkspaceViewMode; label: string }[] = [
    { id: 'chord_view', label: 'Viewer' },
    { id: 'chords', label: 'Chords' },
    { id: 'staff', label: 'Staff' },
    { id: 'tab', label: 'TAB' },
    { id: 'combined_3in1', label: '3-in-1' }
  ];

  let dialogEl: HTMLDialogElement | undefined = $state();
  let titleInputEl: HTMLInputElement | undefined = $state();

  let title = $state('New Song Sketch');
  let artist = $state('Original');
  let keyName = $state('C major');
  let timeSignature = $state('4/4');
  let bpm = $state(110);
  let tuningPreset = $state<TuningPresetId>('standard');
  let folderId = $state<string>('');
  let tags = $state<string[]>([]);
  let tagDraft = $state('');
  let template = $state<'blank' | '251' | 'minor251' | 'turnaround' | 'blues12'>('blank');
  let initialView = $state<WorkspaceViewMode>('chords');
  let creatingFolder = $state(false);
  let newFolderDraft = $state('');

  $effect(() => {
    if (!dialogEl) return;
    if (uiStore.projectModalOpen && !dialogEl.open) {
      if (uiStore.projectModalMode === 'edit') {
        const meta = chartStore.project.meta;
        const libMeta = libraryStore.projects.find((p) => p.id === meta.id);
        title = meta.title;
        artist = meta.artist;
        keyName = meta.key || 'C major';
        timeSignature = meta.timeSignature || '4/4';
        bpm = meta.bpm || 110;
        tuningPreset = chartStore.project.settings.tuningPreset;
        folderId = libMeta?.folderId ?? '';
        tags = [...(libMeta?.tags ?? [])];
        initialView = uiStore.activeView;
      } else {
        title = 'Untitled Project';
        artist = 'Original';
        keyName = chartStore.project.meta.key || 'C major';
        timeSignature = '4/4';
        bpm = 110;
        tuningPreset = chartStore.project.settings.tuningPreset || 'standard';
        folderId = uiStore.projectModalDefaultFolderId ?? '';
        tags = [];
        template = 'blank';
        initialView = uiStore.activeView;
      }
      tagDraft = '';
      creatingFolder = false;
      newFolderDraft = '';
      dialogEl.showModal();
      queueMicrotask(() => {
        titleInputEl?.focus();
        titleInputEl?.select();
      });
    } else if (!uiStore.projectModalOpen && dialogEl.open) {
      dialogEl.close();
    }
  });

  function handleClose() {
    uiStore.closeProjectModal();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === dialogEl) {
      handleClose();
    }
  }

  function addTag() {
    const clean = tagDraft.trim().replace(/^#/, '').toLowerCase();
    if (!clean) return;
    if (!tags.includes(clean)) {
      tags = [...tags, clean];
    }
    tagDraft = '';
  }

  function removeTag(tag: string) {
    tags = tags.filter((t) => t !== tag);
  }

  function handleCreateInlineFolder() {
    const clean = newFolderDraft.trim();
    if (!clean) return;
    libraryStore.createFolder(clean);
    const created = libraryStore.folders.find((f) => f.name === clean);
    if (created) {
      folderId = created.id;
    }
    newFolderDraft = '';
    creatingFolder = false;
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (tagDraft.trim()) addTag();

    if (uiStore.projectModalMode === 'edit') {
      if (tuningPreset !== chartStore.project.settings.tuningPreset) {
        chartStore.setTuningPreset(tuningPreset);
      }
      chartStore.updateProjectMeta({
        title: title.trim() || 'Untitled Project',
        artist: artist.trim() || 'Original',
        key: keyName,
        timeSignature,
        bpm,
        folderId: folderId || null,
        tags
      });
      uiStore.setActiveView(initialView);
      handleClose();
      return;
    }

    await chartStore.createProject({
      title: title.trim() || 'Untitled Project',
      artist: artist.trim() || 'Original',
      key: keyName,
      timeSignature,
      bpm,
      tuningPreset,
      folderId: folderId || null,
      tags,
      template,
      viewMode: initialView
    });
    uiStore.setActiveView(initialView);
    uiStore.setWorkspaceSurface('editor');
    handleClose();
  }
</script>

<dialog
  bind:this={dialogEl}
  class="project-dialog"
  aria-labelledby="project-dialog-title"
  onclose={handleClose}
  onclick={handleBackdropClick}
>
  <form class="dialog-panel" onsubmit={handleSubmit}>
    <header class="dialog-header">
      <div>
        <h2 id="project-dialog-title" class="dialog-title">
          {uiStore.projectModalMode === 'edit' ? 'Project Details & Organization' : 'New Project'}
        </h2>
        <p class="dialog-subtitle">
          {uiStore.projectModalMode === 'edit'
            ? 'Rename, set key & meter, and organize into collections and tags.'
            : 'Start a fresh chart from scratch, a progression template, or pick your notation view.'}
        </p>
      </div>
      <button type="button" class="close-btn" aria-label="Close project dialog" onclick={handleClose}>
        ×
      </button>
    </header>

    {#if uiStore.projectModalMode === 'create'}
      <section class="form-section">
        <span class="section-label">Start With</span>
        <div class="template-grid">
          {#each TEMPLATES as tpl (tpl.id)}
            <button
              type="button"
              class={['tpl-card', template === tpl.id && 'is-active']}
              onclick={() => (template = tpl.id)}
            >
              <strong>{tpl.label}</strong>
              <span>{tpl.hint}</span>
            </button>
          {/each}
        </div>
      </section>
    {/if}

    <div class="form-grid">
      <label class="field span-2">
        <span class="field-label">Project Name</span>
        <input
          bind:this={titleInputEl}
          type="text"
          class="text-input"
          required
          placeholder="e.g. Late Night Blues in Bb"
          bind:value={title}
        />
      </label>

      <label class="field">
        <span class="field-label">Artist / Composer</span>
        <input
          type="text"
          class="text-input"
          placeholder="Original"
          bind:value={artist}
        />
      </label>

      <label class="field">
        <span class="field-label">Collection / Folder</span>
        {#if creatingFolder}
          <div class="inline-folder-row">
            <input
              type="text"
              class="text-input"
              placeholder="Collection name…"
              bind:value={newFolderDraft}
              onkeydown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateInlineFolder();
                }
              }}
            />
            <button type="button" class="mini-btn" onclick={handleCreateInlineFolder}>Add</button>
            <button type="button" class="mini-btn" onclick={() => (creatingFolder = false)}>×</button>
          </div>
        {:else}
          <div class="inline-folder-row">
            <select class="text-input" bind:value={folderId}>
              <option value="">Unfiled</option>
              {#each libraryStore.folders as folder (folder.id)}
                <option value={folder.id}>{folder.name}</option>
              {/each}
            </select>
            <button
              type="button"
              class="mini-btn"
              title="New Collection"
              onclick={() => (creatingFolder = true)}
            >
              + Folder
            </button>
          </div>
        {/if}
      </label>

      <label class="field">
        <span class="field-label">Key Center</span>
        <select class="text-input" bind:value={keyName}>
          {#each KEY_OPTIONS as k (k)}
            <option value={k}>{k}</option>
          {/each}
        </select>
      </label>

      <div class="dual-mini">
        <label class="field">
          <span class="field-label">Meter</span>
          <select class="text-input" bind:value={timeSignature}>
            {#each TIME_SIGNATURES as ts (ts)}
              <option value={ts}>{ts}</option>
            {/each}
          </select>
        </label>

        <label class="field">
          <span class="field-label">Tempo (BPM)</span>
          <input
            type="number"
            min="40"
            max="240"
            class="text-input tabular-nums"
            bind:value={bpm}
          />
        </label>
      </div>

      <label class="field">
        <span class="field-label">Tuning</span>
        <select class="text-input" bind:value={tuningPreset}>
          {#each TUNING_PRESETS as preset (preset.id)}
            <option value={preset.id}>{preset.label}</option>
          {/each}
        </select>
      </label>

      <div class="field">
        <span class="field-label">Notation Layout</span>
        <div class="view-chips" role="group" aria-label="Workspace view">
          {#each VIEWS as v (v.id)}
            <button
              type="button"
              class={['view-chip', initialView === v.id && 'is-active']}
              onclick={() => (initialView = v.id)}
            >
              {v.label}
            </button>
          {/each}
        </div>
      </div>

      <div class="field span-2">
        <span class="field-label">Tags</span>
        <div class="tags-editor">
          {#each tags as tag (tag)}
            <span class="tag-pill">
              #{tag}
              <button
                type="button"
                class="tag-x"
                aria-label={`Remove tag ${tag}`}
                onclick={() => removeTag(tag)}
              >
                ×
              </button>
            </span>
          {/each}
          <input
            type="text"
            class="tag-input"
            placeholder="Add tag (e.g. jazz, capo2, practice)…"
            bind:value={tagDraft}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault();
                addTag();
              }
            }}
          />
          {#if tagDraft.trim()}
            <button type="button" class="mini-btn" onclick={addTag}>Add</button>
          {/if}
        </div>
      </div>
    </div>

    <footer class="dialog-footer">
      {#if uiStore.projectModalMode === 'create'}
        <div class="quick-links">
          <button
            type="button"
            class="secondary-action-btn"
            onclick={() => {
              handleClose();
              uiStore.setInspectorTab('parser');
            }}
          >
            Paste Transcript…
          </button>
          <button
            type="button"
            class="secondary-action-btn"
            onclick={() => {
              handleClose();
              uiStore.openSearch();
            }}
          >
            Browse Standards (⌘K)
          </button>
        </div>
      {:else}
        <div></div>
      {/if}

      <div class="footer-actions">
        <button type="button" class="secondary-action-btn" onclick={handleClose}>Cancel</button>
        <button type="submit" class="primary-btn">
          {uiStore.projectModalMode === 'edit' ? 'Save Changes' : 'Create Project'}
        </button>
      </div>
    </footer>
  </form>
</dialog>

<style>
  .project-dialog {
    inline-size: min(620px, calc(100dvw - 32px));
    max-block-size: min(90dvh, 760px);
    padding: 0;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background-color: var(--surface-elevated);
    color: var(--text-primary);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.48);
  }

  .project-dialog::backdrop {
    background-color: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(4px);
  }

  :global(:root[data-glass='true']) .project-dialog {
    background-color: var(--glass-elevated-bg, var(--surface-elevated));
    backdrop-filter: blur(24px) saturate(165%);
    -webkit-backdrop-filter: blur(24px) saturate(165%);
  }

  .dialog-panel {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-5);
  }

  .dialog-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .dialog-title {
    font-size: var(--text-section);
    font-weight: 700;
  }

  .dialog-subtitle {
    margin-block-start: 2px;
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .close-btn {
    min-inline-size: 30px;
    min-block-size: 30px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: 1.15rem;
    line-height: 1;
  }

  .form-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .section-label,
  .field-label {
    font-size: var(--text-micro);
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .template-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .tpl-card {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    text-align: start;
  }

  .tpl-card strong {
    font-size: var(--text-meta);
    color: var(--text-primary);
  }

  .tpl-card span {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .tpl-card.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-inline-size: 0;
  }

  .field.span-2 {
    grid-column: 1 / -1;
  }

  .dual-mini {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }

  .text-input {
    inline-size: 100%;
    min-block-size: 34px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-size: var(--text-meta);
  }

  .inline-folder-row {
    display: flex;
    gap: 6px;
  }

  .mini-btn {
    flex-shrink: 0;
    min-block-size: 34px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .mini-btn:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .view-chips {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 4px;
    padding: 3px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
  }

  .view-chip {
    min-block-size: 26px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .view-chip.is-active {
    background-color: var(--surface-card);
    color: var(--text-primary);
    box-shadow: inset 0 1px 0 var(--chrome-top, rgba(255, 255, 255, 0.14));
  }

  .tags-editor {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    min-block-size: 38px;
    padding: 5px 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
  }

  .tag-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    background-color: var(--surface-active);
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--color-accent);
  }

  .tag-x {
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.85rem;
    line-height: 1;
  }

  .tag-input {
    flex: 1;
    min-inline-size: 140px;
    border: 0;
    background: transparent;
    font-size: var(--text-meta);
    outline: none;
  }

  .dialog-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-block-start: var(--space-2);
    border-block-start: 1px solid var(--border-subtle);
  }

  .quick-links,
  .footer-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .secondary-action-btn {
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    font-size: var(--text-meta);
    color: var(--text-secondary);
  }

  .primary-btn {
    min-block-size: 32px;
    padding-inline: var(--space-4);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .project-dialog {
      inline-size: calc(100dvw - 16px);
      max-block-size: 88dvh;
    }

    .dialog-panel {
      padding: 16px;
    }

    .text-input,
    .tag-input {
      font-size: 16px;
      min-block-size: 40px;
    }

    .view-chip,
    .mini-btn,
    .secondary-action-btn,
    .primary-btn {
      min-block-size: 38px;
    }
  }

  @media (max-width: 560px) {
    .template-grid,
    .form-grid {
      grid-template-columns: 1fr;
    }
  }
</style>

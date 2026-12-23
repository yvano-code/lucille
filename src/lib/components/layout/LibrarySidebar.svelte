<script lang="ts">
  import { i18nStore } from '../../i18n/i18nStore.svelte';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { contextMenuStore, type ContextMenuEntry } from '../../stores/contextMenuStore.svelte';
  import { libraryStore } from '../../stores/libraryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { FolderRecord, ProjectMetadata, SmartViewId } from '../../types/schema';
  import { openProjectContextMenu } from '../../workspace/projectContextMenu';

  const SMART_VIEWS: { id: SmartViewId; key: string }[] = [
    { id: 'all', key: 'allCharts' },
    { id: 'pinned', key: 'pinned' },
    { id: 'recent', key: 'recent' },
    { id: 'unfiled', key: 'unfiled' }
  ];

  let addingFolder = $state(false);
  let newFolderName = $state('');
  let tagsExpanded = $state(false);

  let renamingFolderId = $state<string | null>(null);
  let folderNameDraft = $state('');
  let folderRenameInputEl: HTMLInputElement | undefined = $state();

  let renamingProjectId = $state<string | null>(null);
  let projectTitleDraft = $state('');
  let projectRenameInputEl: HTMLInputElement | undefined = $state();

  let draggedProjectId = $state<string | null>(null);
  let dragTargetFolderId = $state<string | null>(null);

  const activeScopeLabel = $derived.by(() => {
    const af = libraryStore.activeFolderId;
    const smart = SMART_VIEWS.find((v) => v.id === af);
    if (smart) return i18nStore.t(smart.key);
    const folder = libraryStore.folders.find((f) => f.id === af);
    return folder?.name ?? 'Projects';
  });

  function submitNewFolder(e: SubmitEvent) {
    e.preventDefault();
    if (newFolderName.trim()) {
      libraryStore.createFolder(newFolderName);
      newFolderName = '';
      addingFolder = false;
    }
  }

  function smartCount(id: SmartViewId): number {
    return libraryStore.smartCounts[id];
  }

  function startRenameFolder(folder: FolderRecord) {
    renamingFolderId = folder.id;
    folderNameDraft = folder.name;
    queueMicrotask(() => {
      folderRenameInputEl?.focus();
      folderRenameInputEl?.select();
    });
  }

  function commitRenameFolder() {
    if (!renamingFolderId) return;
    const id = renamingFolderId;
    const next = folderNameDraft.trim();
    renamingFolderId = null;
    if (next) {
      libraryStore.renameFolder(id, next);
    }
  }

  function startRenameProject(proj: ProjectMetadata) {
    renamingProjectId = proj.id;
    projectTitleDraft = proj.title;
    queueMicrotask(() => {
      projectRenameInputEl?.focus();
      projectRenameInputEl?.select();
    });
  }

  async function commitRenameProject() {
    if (!renamingProjectId) return;
    const id = renamingProjectId;
    const next = projectTitleDraft.trim();
    renamingProjectId = null;
    if (next) {
      await chartStore.renameProjectById(id, next);
    }
  }

  function handleFolderContextMenu(e: MouseEvent, folder: FolderRecord) {
    const items: ContextMenuEntry[] = [
      {
        id: 'folder-new-proj',
        label: `New Project in "${folder.name}"…`,
        onSelect: () => uiStore.openNewProjectModal(folder.id)
      },
      {
        id: 'folder-open-browser',
        label: `Open "${folder.name}" in Library Grid`,
        onSelect: () => {
          libraryStore.setActiveFolder(folder.id);
          uiStore.setWorkspaceSurface('library');
        }
      },
      {
        id: 'folder-rename',
        label: 'Rename Collection…',
        onSelect: () => startRenameFolder(folder)
      },
      { type: 'divider' },
      {
        id: 'folder-delete',
        label: 'Delete Collection (Keep Projects)',
        danger: true,
        onSelect: () => libraryStore.deleteFolder(folder.id)
      }
    ];
    contextMenuStore.openFromEvent(e, items, `Collection · ${folder.name}`);
  }

  function handleSidebarNewProject() {
    const af = libraryStore.activeFolderId;
    const defaultFolder =
      af !== 'all' && af !== 'pinned' && af !== 'recent' && af !== 'unfiled' ? af : null;
    uiStore.openNewProjectModal(defaultFolder);
  }
</script>

<nav class="sidebar-nav" aria-label="Projects and Library">
  <div class="sidebar-top-actions">
    <button type="button" class="sidebar-new-btn" onclick={handleSidebarNewProject}>
      + New Project
    </button>
    <button
      type="button"
      class="sidebar-browse-btn secondary-action-btn"
      onclick={() => uiStore.setWorkspaceSurface(uiStore.workspaceSurface === 'library' ? 'editor' : 'library')}
    >
      {uiStore.workspaceSurface === 'library' ? 'Editor' : 'Grid'}
    </button>
  </div>

  <section class="nav-section">
    <h2 class="section-heading">{i18nStore.t('smartViews')}</h2>
    <div class="smart-grid" role="list">
      {#each SMART_VIEWS as view (view.id)}
        <button
          type="button"
          class={[
            'smart-tile',
            libraryStore.activeFolderId === view.id && 'is-active',
            view.id === 'unfiled' && dragTargetFolderId === '__unfiled__' && 'is-drop-target'
          ]}
          onclick={() => libraryStore.setActiveFolder(view.id)}
          ondragover={(e) => {
            if (view.id === 'unfiled' && draggedProjectId) {
              e.preventDefault();
              dragTargetFolderId = '__unfiled__';
            }
          }}
          ondragleave={() => {
            if (dragTargetFolderId === '__unfiled__') dragTargetFolderId = null;
          }}
          ondrop={(e) => {
            if (view.id === 'unfiled' && draggedProjectId) {
              e.preventDefault();
              libraryStore.moveToFolder(draggedProjectId, null);
              draggedProjectId = null;
              dragTargetFolderId = null;
            }
          }}
        >
          <span class="smart-label">{i18nStore.t(view.key)}</span>
          <span class="count-pill tabular-nums">{smartCount(view.id)}</span>
        </button>
      {/each}
    </div>
  </section>

  <section class="nav-section">
    <div class="section-header-row">
      <h2 class="section-heading">Collections</h2>
      <button
        type="button"
        class="text-action-btn"
        aria-label="New collection folder"
        title="New collection folder"
        onclick={() => (addingFolder = !addingFolder)}
      >
        +
      </button>
    </div>

    {#if addingFolder}
      <form class="new-folder-form" onsubmit={submitNewFolder}>
        <label for="new-folder-input" class="visually-hidden">Collection name</label>
        <input
          id="new-folder-input"
          type="text"
          class="new-folder-input"
          placeholder="Collection name…"
          bind:value={newFolderName}
        />
        <button type="submit" class="new-folder-submit">Add</button>
      </form>
    {/if}

    <div class="collections-chips" role="list">
      {#each libraryStore.folders as folder (folder.id)}
        {#if renamingFolderId === folder.id}
          <form
            class="new-folder-form inline-full"
            onsubmit={(e) => {
              e.preventDefault();
              commitRenameFolder();
            }}
          >
            <input
              bind:this={folderRenameInputEl}
              type="text"
              class="new-folder-input"
              aria-label="Rename collection"
              bind:value={folderNameDraft}
              onblur={commitRenameFolder}
              onkeydown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  renamingFolderId = null;
                }
              }}
            />
          </form>
        {:else}
          <button
            type="button"
            class={[
              'collection-pill',
              libraryStore.activeFolderId === folder.id && 'is-active',
              dragTargetFolderId === folder.id && 'is-drop-target'
            ]}
            title="Click to filter · Drag projects here · Right-click for options"
            onclick={() => libraryStore.setActiveFolder(folder.id)}
            ondblclick={() => startRenameFolder(folder)}
            oncontextmenu={(e) => handleFolderContextMenu(e, folder)}
            ondragover={(e) => {
              if (draggedProjectId) {
                e.preventDefault();
                dragTargetFolderId = folder.id;
              }
            }}
            ondragleave={() => {
              if (dragTargetFolderId === folder.id) dragTargetFolderId = null;
            }}
            ondrop={(e) => {
              if (draggedProjectId) {
                e.preventDefault();
                libraryStore.moveToFolder(draggedProjectId, folder.id);
                draggedProjectId = null;
                dragTargetFolderId = null;
              }
            }}
          >
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
            <span class="collection-name">{folder.name}</span>
            <span class="count-pill tabular-nums">{libraryStore.folderCounts[folder.id] ?? 0}</span>
          </button>
        {/if}
      {/each}
    </div>
  </section>

  <section class="nav-section charts-section">
    <div class="section-header-row">
      <h2 class="section-heading active-scope-heading">
        {activeScopeLabel}
        <span class="scope-count tabular-nums">({libraryStore.filteredProjects.length})</span>
      </h2>
      <button
        type="button"
        class="mode-toggle"
        onclick={() => uiStore.setWorkspaceSurface(uiStore.workspaceSurface === 'library' ? 'editor' : 'library')}
      >
        {uiStore.workspaceSurface === 'library' ? 'Editor' : 'Browse'}
      </button>
    </div>

    {#if libraryStore.selectedTags.length > 0}
      <div class="active-tag-strip">
        {#each libraryStore.selectedTags as tag (tag)}
          <button type="button" class="tag-chip is-selected" onclick={() => libraryStore.toggleTag(tag)}>
            #{tag} ×
          </button>
        {/each}
        <button type="button" class="clear-tags-btn" onclick={() => libraryStore.clearTagFilters()}>
          Clear
        </button>
      </div>
    {/if}

    <ul class="nav-list projects-scroll" role="list">
      {#if libraryStore.filteredProjects.length === 0}
        <li class="sidebar-empty-note">
          <span>No projects in {activeScopeLabel}.</span>
          <button type="button" class="empty-new-link" onclick={handleSidebarNewProject}>
            + Create one here
          </button>
        </li>
      {:else}
        {#each libraryStore.filteredProjects as proj (proj.id)}
          <li class="proj-row-li">
            {#if renamingProjectId === proj.id}
              <form
                class="new-folder-form"
                onsubmit={(e) => {
                  e.preventDefault();
                  void commitRenameProject();
                }}
              >
                <input
                  bind:this={projectRenameInputEl}
                  type="text"
                  class="new-folder-input"
                  aria-label="Rename project"
                  bind:value={projectTitleDraft}
                  onblur={() => void commitRenameProject()}
                  onkeydown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      renamingProjectId = null;
                    }
                  }}
                />
              </form>
            {:else}
              <div class={['proj-item-wrap', chartStore.project.meta.id === proj.id && 'is-active']}>
                <button
                  type="button"
                  class="chart-link"
                  draggable="true"
                  title="Click to open · Drag onto a collection · Right-click for options"
                  onclick={async () => {
                    await chartStore.loadProjectById(proj.id);
                    uiStore.setWorkspaceSurface('editor');
                  }}
                  oncontextmenu={(e) =>
                    openProjectContextMenu(e, proj, {
                      onStartRename: () => startRenameProject(proj)
                    })
                  }
                  ondragstart={(e) => {
                    draggedProjectId = proj.id;
                    e.dataTransfer?.setData('text/plain', proj.id);
                  }}
                  ondragend={() => {
                    draggedProjectId = null;
                    dragTargetFolderId = null;
                  }}
                >
                  <span class="chart-link-title">
                    {#if proj.pinned}<span class="pin-mark">★</span>{/if}
                    {proj.title}
                  </span>
                  <span class="chart-link-meta">{proj.key ?? ''} · {proj.bpm ?? 120} BPM</span>
                </button>

                <button
                  type="button"
                  class="proj-more-btn"
                  aria-label={`Project options for ${proj.title}`}
                  onclick={(e) =>
                    openProjectContextMenu(e, proj, {
                      onStartRename: () => startRenameProject(proj)
                    })
                  }
                >
                  ⋮
                </button>
              </div>
            {/if}
          </li>
        {/each}
      {/if}
    </ul>
  </section>

  <section class="nav-section tags-footer-section">
    <div class="section-header-row">
      <button
        type="button"
        class="tags-collapse-btn"
        aria-expanded={tagsExpanded}
        onclick={() => (tagsExpanded = !tagsExpanded)}
      >
        <span class="section-heading">{i18nStore.t('tags')}</span>
        <span class="tags-chevron">{tagsExpanded ? '▾' : '▸'}</span>
      </button>

      {#if tagsExpanded}
        <button
          type="button"
          class="mode-toggle"
          onclick={() => libraryStore.toggleTagMatchMode()}
        >
          {libraryStore.tagMatchMode.toUpperCase()}
        </button>
      {:else if libraryStore.selectedTags.length > 0}
        <span class="scope-count tabular-nums">{libraryStore.selectedTags.length} active</span>
      {/if}
    </div>

    {#if tagsExpanded}
      <div class="tag-cloud">
        {#each libraryStore.allTags as tag (tag.name)}
          <button
            type="button"
            class={['tag-chip', libraryStore.selectedTags.includes(tag.name) && 'is-selected']}
            aria-pressed={libraryStore.selectedTags.includes(tag.name)}
            onclick={() => libraryStore.toggleTag(tag.name)}
          >
            #{tag.name}
          </button>
        {/each}
      </div>
    {/if}
  </section>
</nav>

<style>
  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-4) var(--space-3);
    block-size: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .sidebar-top-actions {
    display: flex;
    gap: 6px;
  }

  .sidebar-new-btn {
    flex: 1;
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .sidebar-browse-btn {
    min-block-size: 32px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .nav-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .section-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-inline: var(--space-1);
  }

  .section-heading {
    padding-inline: var(--space-1);
    font-size: var(--text-micro);
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-muted);
  }

  .section-header-row .section-heading {
    padding-inline: 0;
  }

  .active-scope-heading {
    color: var(--text-primary);
  }

  .scope-count {
    font-weight: 500;
    color: var(--text-muted);
  }

  .smart-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
  }

  .smart-tile {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    min-block-size: 30px;
    padding: 4px 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: var(--text-micro);
    font-weight: 500;
    text-align: start;
  }

  .smart-tile:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .smart-tile.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
    font-weight: 700;
  }

  .smart-tile.is-drop-target {
    border-style: dashed;
    border-color: var(--color-accent);
  }

  .smart-label,
  .collection-name {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .collections-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .collection-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    max-inline-size: 100%;
    min-block-size: 28px;
    padding: 3px 9px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: var(--text-micro);
    font-weight: 500;
  }

  .collection-pill:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .collection-pill.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--text-primary);
    font-weight: 700;
  }

  .collection-pill.is-drop-target {
    border-style: dashed;
    border-color: var(--color-accent);
  }

  .nav-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .count-pill {
    font-size: 11px;
    color: var(--text-muted);
  }

  .text-action-btn {
    min-inline-size: 24px;
    min-block-size: 24px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-secondary);
    font-size: 1rem;
    line-height: 1;
  }

  .text-action-btn:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .mode-toggle {
    padding: 2px 6px;
    border: 1px solid var(--border-subtle);
    border-radius: 4px;
    background: transparent;
    font-family: var(--font-mono);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .mode-toggle:hover {
    color: var(--text-primary);
    border-color: var(--border-strong);
  }

  .new-folder-form {
    display: flex;
    gap: var(--space-1);
    padding-inline: var(--space-1);
  }

  .inline-full {
    inline-size: 100%;
  }

  .new-folder-input {
    flex: 1;
    min-inline-size: 0;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
  }

  .new-folder-submit {
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
    font-weight: 600;
  }

  .charts-section {
    flex: 1;
    min-block-size: 0;
    padding-block-start: var(--space-3);
    border-block-start: 1px solid var(--border-subtle);
  }

  .projects-scroll {
    overflow-y: auto;
    min-block-size: 0;
  }

  .active-tag-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }

  .clear-tags-btn {
    padding: 2px 6px;
    border: 0;
    background: transparent;
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .sidebar-empty-note {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: var(--space-3) var(--space-2);
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .empty-new-link {
    align-self: flex-start;
    padding: 0;
    border: 0;
    background: transparent;
    font-size: var(--text-micro);
    font-weight: 700;
    color: var(--color-accent);
  }

  .proj-item-wrap {
    display: flex;
    align-items: center;
    gap: 2px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
  }

  .proj-item-wrap:hover {
    background-color: var(--surface-hover);
  }

  .proj-item-wrap.is-active {
    background-color: var(--surface-card);
    border-color: var(--border-subtle);
  }

  .chart-link {
    flex: 1;
    min-inline-size: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--space-2);
    border: 0;
    background: transparent;
    text-align: start;
  }

  .chart-link-title {
    font-size: var(--text-meta);
    font-weight: 600;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pin-mark {
    color: var(--color-accent);
    font-size: 0.72rem;
  }

  .chart-link-meta {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .proj-more-btn {
    flex-shrink: 0;
    min-inline-size: 24px;
    min-block-size: 28px;
    margin-inline-end: 2px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.9rem;
    opacity: 0;
  }

  .proj-item-wrap:hover .proj-more-btn,
  .proj-item-wrap:focus-within .proj-more-btn {
    opacity: 1;
  }

  .proj-more-btn:hover {
    background-color: var(--surface-active);
    color: var(--text-primary);
  }

  .tags-footer-section {
    padding-block-start: var(--space-2);
    border-block-start: 1px solid var(--border-subtle);
  }

  .tags-collapse-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 0;
    border: 0;
    background: transparent;
    text-align: start;
  }

  .tags-chevron {
    font-size: 0.7rem;
    color: var(--text-muted);
  }

  .tag-cloud {
    display: flex;
    flex-wrap: wrap;
    flex-wrap: balance;
    gap: var(--space-1);
    padding-inline: var(--space-1);
  }

  .tag-chip {
    min-block-size: 24px;
    padding-inline: var(--space-2);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background: transparent;
    color: var(--text-secondary);
    font-size: var(--text-micro);
  }

  .tag-chip:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .tag-chip.is-selected {
    background-color: var(--surface-active);
    border-color: var(--color-accent);
    color: var(--text-primary);
    font-weight: 600;
  }
</style>

<script lang="ts">
  import { i18nStore } from '../../i18n/i18nStore.svelte';
  import { libraryStore } from '../../stores/libraryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import type { SmartViewId } from '../../types/schema';
  import ProjectGridView from './ProjectGridView.svelte';
  import ProjectListView from './ProjectListView.svelte';

  const SMART_VIEWS: { id: SmartViewId; key: string }[] = [
    { id: 'all', key: 'allCharts' },
    { id: 'pinned', key: 'pinned' },
    { id: 'recent', key: 'recent' },
    { id: 'unfiled', key: 'unfiled' }
  ];

  let addingCollection = $state(false);
  let newCollectionName = $state('');

  function submitCollection(e: SubmitEvent) {
    e.preventDefault();
    if (newCollectionName.trim()) {
      libraryStore.createFolder(newCollectionName);
      newCollectionName = '';
      addingCollection = false;
    }
  }

  function handleNewChart() {
    const af = libraryStore.activeFolderId;
    const defaultFolder =
      af !== 'all' && af !== 'pinned' && af !== 'recent' && af !== 'unfiled' ? af : null;
    uiStore.openNewProjectModal(defaultFolder);
  }
</script>

<div class="browser-root">
  <header class="browser-header">
    <div>
      <h1 class="browser-title">Chart Library</h1>
      <p class="browser-subtitle tabular-nums">
        {libraryStore.filteredProjects.length} of {libraryStore.projects.length} charts shown (saved locally in IndexedDB)
      </p>
    </div>

    <div class="browser-actions">
      <label for="library-filter-input" class="visually-hidden">Filter charts</label>
      <input
        id="library-filter-input"
        type="search"
        class="filter-input"
        placeholder="Filter by title, artist, key, or tag…"
        value={libraryStore.searchQuery}
        oninput={(e) => libraryStore.setSearchQuery((e.currentTarget as HTMLInputElement).value)}
      />

      <div class="layout-toggle" role="group" aria-label="Library layout mode">
        <button
          type="button"
          class={['layout-btn', uiStore.libraryLayout === 'grid' && 'is-active']}
          aria-pressed={uiStore.libraryLayout === 'grid'}
          onclick={() => uiStore.setLibraryLayout('grid')}
        >
          Grid
        </button>
        <button
          type="button"
          class={['layout-btn', uiStore.libraryLayout === 'list' && 'is-active']}
          aria-pressed={uiStore.libraryLayout === 'list'}
          onclick={() => uiStore.setLibraryLayout('list')}
        >
          List
        </button>
      </div>

      <button type="button" class="new-chart-btn" onclick={handleNewChart}>
        + New Project
      </button>

      <button
        type="button"
        class="back-btn"
        onclick={() => uiStore.setWorkspaceSurface('editor')}
      >
        Back to Editor
      </button>
    </div>
  </header>

  <section class="compact-scope-bar" aria-label="Smart views and collections">
    <div class="scope-row">
      {#each SMART_VIEWS as view (view.id)}
        <button
          type="button"
          class={['scope-pill', libraryStore.activeFolderId === view.id && 'is-active']}
          onclick={() => libraryStore.setActiveFolder(view.id)}
        >
          <span>{i18nStore.t(view.key)}</span>
          <span class="scope-num tabular-nums">{libraryStore.smartCounts[view.id]}</span>
        </button>
      {/each}

      {#each libraryStore.folders as folder (folder.id)}
        <button
          type="button"
          class={['scope-pill', libraryStore.activeFolderId === folder.id && 'is-active']}
          onclick={() => libraryStore.setActiveFolder(folder.id)}
        >
          <span>{folder.name}</span>
          <span class="scope-num tabular-nums">{libraryStore.folderCounts[folder.id] ?? 0}</span>
        </button>
      {/each}

      <button
        type="button"
        class="scope-pill scope-add-pill"
        onclick={() => (addingCollection = !addingCollection)}
      >
        + Collection
      </button>
    </div>

    {#if addingCollection}
      <form class="inline-collection-form" onsubmit={submitCollection}>
        <input
          type="text"
          class="filter-input"
          aria-label="New collection name"
          placeholder="New collection name…"
          bind:value={newCollectionName}
        />
        <button type="submit" class="new-chart-btn">Add</button>
      </form>
    {/if}
  </section>

  {#if libraryStore.selectedTags.length > 0 || libraryStore.searchQuery}
    <div class="active-filters">
      <span>Active filters:</span>
      {#each libraryStore.selectedTags as tag (tag)}
        <button type="button" class="filter-chip" onclick={() => libraryStore.toggleTag(tag)}>
          #{tag} ×
        </button>
      {/each}
      <button
        type="button"
        class="clear-btn"
        onclick={() => {
          libraryStore.clearTagFilters();
          libraryStore.setSearchQuery('');
        }}
      >
        Clear all
      </button>
    </div>
  {/if}

  {#if libraryStore.filteredProjects.length === 0}
    <div class="empty-state">
      <p>No charts match the current folder or tag filters.</p>
      <button
        type="button"
        class="clear-btn"
        onclick={() => {
          libraryStore.setActiveFolder('all');
          libraryStore.clearTagFilters();
          libraryStore.setSearchQuery('');
        }}
      >
        Reset Library Filters
      </button>
    </div>
  {:else if uiStore.libraryLayout === 'grid'}
    <ProjectGridView />
  {:else}
    <ProjectListView />
  {/if}
</div>

<style>
  .browser-root {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
    max-inline-size: 1440px;
    margin-inline: auto;
    padding: var(--space-6) var(--space-8);
  }

  .browser-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-4);
    padding-block-end: var(--space-4);
    border-block-end: 1px solid var(--border-subtle);
  }

  .browser-title {
    font-size: var(--text-title);
    font-weight: 700;
  }

  .browser-subtitle {
    margin-block-start: 2px;
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .browser-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .filter-input {
    min-inline-size: 220px;
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
  }

  .layout-toggle {
    display: inline-flex;
    padding: 2px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
  }

  .layout-btn {
    min-block-size: 26px;
    padding-inline: var(--space-2);
    border: 0;
    border-radius: 4px;
    background: transparent;
    font-size: var(--text-meta);
    color: var(--text-secondary);
  }

  .layout-btn.is-active {
    background-color: var(--surface-card);
    color: var(--text-primary);
    font-weight: 600;
  }

  .new-chart-btn {
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background-color: var(--color-accent);
    color: var(--color-accent-text);
    font-size: var(--text-meta);
    font-weight: 700;
  }

  .back-btn {
    min-block-size: 32px;
    padding-inline: var(--space-3);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-meta);
  }

  .active-filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .filter-chip {
    padding: 2px 8px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-pill);
    background-color: var(--surface-active);
    font-size: var(--text-micro);
  }

  .clear-btn {
    padding: 4px 8px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-8);
    border: 1px dashed var(--border-strong);
    border-radius: var(--radius-md);
    color: var(--text-muted);
  }

  .compact-scope-bar {
    display: none;
    flex-direction: column;
    gap: 8px;
  }

  .scope-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .scope-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-block-size: 32px;
    padding: 0 11px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    background-color: var(--surface-card);
    color: var(--text-secondary);
    font-size: var(--text-micro);
    font-weight: 600;
  }

  .scope-pill.is-active {
    border-color: var(--color-accent);
    background-color: var(--surface-active);
    color: var(--color-accent);
  }

  .scope-add-pill {
    border-style: dashed;
  }

  .scope-num {
    opacity: 0.72;
  }

  .inline-collection-form {
    display: flex;
    gap: 8px;
  }

  @media (max-width: 1199px) {
    .compact-scope-bar {
      display: flex;
    }
  }

  @media (max-width: 1023px) {
    .browser-root {
      padding: var(--space-4);
    }
  }

  @media (max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse)) {
    .browser-root {
      padding: 12px 12px 20px;
      gap: 12px;
    }

    .browser-header {
      align-items: stretch;
      gap: 10px;
      padding-block-end: 10px;
    }

    .browser-actions {
      inline-size: 100%;
    }

    .filter-input {
      flex: 1 1 100%;
      min-inline-size: 0;
      min-block-size: 40px;
      font-size: 16px;
    }

    .layout-btn,
    .new-chart-btn {
      min-block-size: 38px;
    }

    .new-chart-btn {
      flex: 1;
    }

    .back-btn {
      display: none;
    }

    .scope-row {
      flex-wrap: nowrap;
      overflow-x: auto;
      padding-bottom: 2px;
    }

    .scope-pill {
      flex-shrink: 0;
      min-block-size: 36px;
    }
  }
</style>

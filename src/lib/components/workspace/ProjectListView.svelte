<script lang="ts">
  import { getTuningPreset } from '../../engine/chordDb';
  import { downloadTextFile, serializeChartJson, slugifyFilename } from '../../engine/jsonExport';
  import { storageAdapter } from '../../engine/storageAdapter';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { libraryStore, type LibrarySortField } from '../../stores/libraryStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import { openProjectContextMenu } from '../../workspace/projectContextMenu';

  function formatDateShort(iso: string): string {
    try {
      return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(
        new Date(iso)
      );
    } catch {
      return '';
    }
  }

  function sortIndicator(field: LibrarySortField): string {
    if (libraryStore.sortBy !== field) return '';
    return libraryStore.sortDirection === 'asc' ? ' ▲' : ' ▼';
  }

  async function openChart(projectId: string) {
    await chartStore.loadProjectById(projectId);
    uiStore.setWorkspaceSurface('editor');
  }

  async function exportProjectJson(projectId: string, title: string) {
    const chart = await storageAdapter.loadChart(projectId);
    if (!chart) return;
    downloadTextFile(`${slugifyFilename(title)}.lucille.json`, serializeChartJson(chart));
  }

  function handleFolderChange(projectId: string, e: Event) {
    const val = (e.currentTarget as HTMLSelectElement).value;
    libraryStore.moveToFolder(projectId, val === '' ? null : val);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="table-wrapper" tabindex="0" role="region" aria-labelledby="library-table-caption">
  <table class="library-table">
    <caption id="library-table-caption" class="visually-hidden">Saved guitar chord charts</caption>
    <thead>
      <tr>
        <th scope="col">
          <button type="button" class="sort-btn" onclick={() => libraryStore.setSort('title')}>
            Title{sortIndicator('title')}
          </button>
        </th>
        <th scope="col">
          <button type="button" class="sort-btn" onclick={() => libraryStore.setSort('artist')}>
            Artist{sortIndicator('artist')}
          </button>
        </th>
        <th scope="col">
          <button type="button" class="sort-btn" onclick={() => libraryStore.setSort('key')}>
            Key{sortIndicator('key')}
          </button>
        </th>
        <th scope="col">
          <button type="button" class="sort-btn" onclick={() => libraryStore.setSort('bpm')}>
            BPM{sortIndicator('bpm')}
          </button>
        </th>
        <th scope="col">Tuning</th>
        <th scope="col">Folder / Tags</th>
        <th scope="col">
          <button type="button" class="sort-btn" onclick={() => libraryStore.setSort('updatedAt')}>
            Modified{sortIndicator('updatedAt')}
          </button>
        </th>
        <th scope="col"><span class="visually-hidden">Actions</span></th>
      </tr>
    </thead>
    <tbody>
      {#each libraryStore.filteredProjects as proj (proj.id)}
        {@const preset = getTuningPreset(proj.tuningPreset)}
        <tr
          class={[chartStore.project.meta.id === proj.id && 'is-active']}
          oncontextmenu={(e) => openProjectContextMenu(e, proj)}
        >
          <th scope="row">
            <button type="button" class="row-title-btn" onclick={() => openChart(proj.id)}>
              {#if proj.pinned}
                <span class="pin-star" aria-label="Pinned">★</span>
              {/if}
              <span>{proj.title}</span>
            </button>
          </th>
          <td data-label="Artist">{proj.artist ?? '—'}</td>
          <td data-label="Key">{proj.key ?? '—'}</td>
          <td data-label="BPM" class="tabular-nums">{proj.bpm ?? '—'}</td>
          <td data-label="Tuning">{preset.shortLabel}</td>
          <td data-label="Folder / Tags">
            <div class="folder-tags-cell">
              <label for={`folder-sel-${proj.id}`} class="visually-hidden">
                Folder for {proj.title}
              </label>
              <select
                id={`folder-sel-${proj.id}`}
                class="folder-select"
                value={proj.folderId ?? ''}
                onchange={(e) => handleFolderChange(proj.id, e)}
              >
                <option value="">Unfiled</option>
                {#each libraryStore.folders as folder (folder.id)}
                  <option value={folder.id}>{folder.name}</option>
                {/each}
              </select>
              {#if proj.tags.length > 0}
                <span class="inline-tags">{proj.tags.map((t) => `#${t}`).join(' ')}</span>
              {/if}
            </div>
          </td>
          <td data-label="Modified" class="tabular-nums">{formatDateShort(proj.updatedAt)}</td>
          <td class="actions-cell">
            <div class="row-actions">
              <button
                type="button"
                class="mini-btn"
                aria-label={proj.pinned ? `Unpin ${proj.title}` : `Pin ${proj.title}`}
                onclick={() => libraryStore.togglePin(proj.id)}
              >
                {proj.pinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                type="button"
                class="mini-btn"
                onclick={() => libraryStore.duplicateProject(proj.id)}
              >
                Dup
              </button>
              <button
                type="button"
                class="mini-btn"
                onclick={() => exportProjectJson(proj.id, proj.title)}
              >
                JSON
              </button>
              <button
                type="button"
                class="mini-btn danger"
                onclick={() => libraryStore.deleteProject(proj.id)}
              >
                Del
              </button>
            </div>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .table-wrapper {
    container-type: inline-size;
    overflow: auto;
    max-inline-size: 100%;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
  }

  .library-table {
    inline-size: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: var(--text-meta);
  }

  thead th {
    position: sticky;
    inset-block-start: 0;
    z-index: 1;
    padding: var(--space-2) var(--space-3);
    background-color: var(--surface-panel);
    border-block-end: 1px solid var(--border-subtle);
    text-align: start;
    font-size: var(--text-micro);
    font-weight: 700;
    color: var(--text-muted);
    white-space: nowrap;
  }

  .sort-btn {
    padding: 0;
    border: 0;
    background: transparent;
    font: inherit;
    color: inherit;
  }

  .sort-btn:hover {
    color: var(--text-primary);
  }

  tbody th,
  tbody td {
    padding: var(--space-2) var(--space-3);
    border-block-end: 1px solid var(--border-subtle);
    text-align: start;
    vertical-align: middle;
    color: var(--text-secondary);
  }

  tbody tr:last-child th,
  tbody tr:last-child td {
    border-block-end: 0;
  }

  tbody tr:hover {
    background-color: var(--surface-hover);
  }

  tbody tr.is-active {
    background-color: var(--surface-active);
  }

  .row-title-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0;
    border: 0;
    background: transparent;
    font-weight: 700;
    color: var(--text-primary);
    text-align: start;
  }

  .pin-star {
    color: var(--color-accent);
  }

  .folder-tags-cell {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .folder-select {
    padding: 2px 6px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
    font-size: var(--text-micro);
  }

  .inline-tags {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .row-actions {
    display: inline-flex;
    gap: 4px;
  }

  .mini-btn {
    min-block-size: 24px;
    padding: 2px 7px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-canvas);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .mini-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  .mini-btn.danger:hover {
    color: var(--color-avoid-note);
  }

  @container (width < 640px) {
    .library-table,
    thead,
    tbody,
    tr,
    th,
    td {
      display: block;
    }

    thead {
      display: none;
    }

    tbody tr {
      padding: var(--space-3);
      border-block-end: 1px solid var(--border-subtle);
    }

    tbody th,
    tbody td {
      border: 0;
      padding: 4px 0;
    }

    tbody td[data-label]::before {
      content: attr(data-label) ': ';
      font-weight: 600;
      color: var(--text-muted);
    }
  }
</style>

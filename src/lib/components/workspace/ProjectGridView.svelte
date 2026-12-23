<script lang="ts">
  import { getTuningPreset } from '../../engine/chordDb';
  import { chartStore } from '../../stores/chartStore.svelte';
  import { libraryStore } from '../../stores/libraryStore.svelte';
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

  async function openChart(projectId: string) {
    await chartStore.loadProjectById(projectId);
    uiStore.setWorkspaceSurface('editor');
  }
</script>

<div class="library-grid">
  {#each libraryStore.filteredProjects as proj (proj.id)}
    {@const preset = getTuningPreset(proj.tuningPreset)}
    {@const folderName = libraryStore.folders.find((f) => f.id === proj.folderId)?.name}
    <article
      class={[
        'project-card',
        chartStore.project.meta.id === proj.id && 'is-active'
      ]}
      oncontextmenu={(e) => openProjectContextMenu(e, proj)}
    >
      <header class="card-top">
        <button type="button" class="card-open-btn" onclick={() => openChart(proj.id)}>
          <h3 class="card-title">{proj.title}</h3>
          {#if proj.artist}
            <p class="card-artist">{proj.artist}</p>
          {/if}
        </button>

        <button
          type="button"
          class={['pin-btn', proj.pinned && 'is-pinned']}
          aria-label={proj.pinned ? `Unpin ${proj.title}` : `Pin ${proj.title}`}
          aria-pressed={proj.pinned}
          onclick={() => libraryStore.togglePin(proj.id)}
        >
          {proj.pinned ? '★' : '☆'}
        </button>
      </header>

      <div class="meta-badges">
        {#if proj.key}
          <span class="meta-badge">{proj.key}</span>
        {/if}
        {#if proj.bpm}
          <span class="meta-badge tabular-nums">{proj.bpm} BPM</span>
        {/if}
        <span class="meta-badge">{preset.shortLabel}</span>
        {#if folderName}
          <span class="meta-badge">{folderName}</span>
        {/if}
      </div>

      {#if proj.tags.length > 0}
        <div class="tags-row">
          {#each proj.tags.slice(0, 3) as tag (tag)}
            <span class="tag-pill">#{tag}</span>
          {/each}
          {#if proj.tags.length > 3}
            <span class="tag-overflow tabular-nums">+{proj.tags.length - 3}</span>
          {/if}
        </div>
      {/if}

      <footer class="card-footer">
        <span class="updated-at">{formatDateShort(proj.updatedAt)}</span>
        <div class="quick-actions">
          <button
            type="button"
            class="action-link"
            onclick={() => libraryStore.duplicateProject(proj.id)}
          >
            Duplicate
          </button>
          <button
            type="button"
            class="action-link danger"
            onclick={() => libraryStore.deleteProject(proj.id)}
          >
            Delete
          </button>
        </div>
      </footer>
    </article>
  {/each}
</div>

<style>
  .library-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
    gap: var(--space-4);
  }

  .project-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    background-color: var(--surface-card);
    transition: border-color 120ms ease;
  }

  .project-card:hover {
    border-color: var(--border-strong);
  }

  .project-card.is-active {
    border-color: var(--color-accent);
  }

  .card-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .card-open-btn {
    flex: 1;
    padding: 0;
    border: 0;
    background: transparent;
    text-align: start;
  }

  .card-title {
    font-size: var(--text-body);
    font-weight: 700;
    color: var(--text-primary);
  }

  .card-artist {
    margin-block-start: 2px;
    font-size: var(--text-meta);
    color: var(--text-muted);
  }

  .pin-btn {
    min-inline-size: 28px;
    min-block-size: 28px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-muted);
    font-size: 1rem;
  }

  .pin-btn.is-pinned {
    color: var(--color-accent);
  }

  .meta-badges {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  .meta-badge {
    padding: 2px 7px;
    border-radius: var(--radius-sm);
    background-color: var(--surface-panel);
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .tags-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
  }

  .tag-pill,
  .tag-overflow {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .card-footer {
    margin-block-start: auto;
    padding-block-start: var(--space-2);
    border-block-start: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .updated-at {
    font-size: var(--text-micro);
    color: var(--text-muted);
  }

  .quick-actions {
    display: inline-flex;
    gap: var(--space-2);
  }

  .action-link {
    padding: 2px 4px;
    border: 0;
    background: transparent;
    font-size: var(--text-micro);
    color: var(--text-secondary);
  }

  .action-link:hover {
    color: var(--text-primary);
    text-decoration: underline;
  }

  .action-link.danger:hover {
    color: var(--color-avoid-note);
  }
</style>

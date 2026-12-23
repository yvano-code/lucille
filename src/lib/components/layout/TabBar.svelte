<script lang="ts">
  import { chartStore } from '../../stores/chartStore.svelte';
  import { uiStore } from '../../stores/uiStore.svelte';
  import { workspaceTabsStore, type WorkspaceTab } from '../../workspace/workspaceTabsStore.svelte';

  let draggedTabId = $state<string | null>(null);

  function activateTab(tab: WorkspaceTab) {
    // Save outgoing tab state first
    workspaceTabsStore.updateActiveTabState(chartStore.project, {
      viewMode: uiStore.activeView,
      gridColumns: chartStore.project.settings.gridColumns,
      selectedChordId: chartStore.selectedChordId
    });

    const target = workspaceTabsStore.switchToTab(tab.tabId);
    if (!target) return;

    if (target.projectSnapshot) {
      chartStore.hydrateFromTabSnapshot(target.projectSnapshot, target.sessionState.selectedChordId);
    }
    uiStore.setActiveView(target.sessionState.viewMode);
    uiStore.setWorkspaceSurface('editor');
  }

  async function handleNewBlankTab() {
    workspaceTabsStore.updateActiveTabState(chartStore.project, {
      viewMode: uiStore.activeView,
      gridColumns: chartStore.project.settings.gridColumns,
      selectedChordId: chartStore.selectedChordId
    });
    await chartStore.createNewChart('Scratchpad');
    uiStore.setWorkspaceSurface('editor');
  }

  function handleDuplicateActive() {
    if (!workspaceTabsStore.activeTabId) return;
    const copy = workspaceTabsStore.duplicateTab(workspaceTabsStore.activeTabId, chartStore.project);
    if (copy?.projectSnapshot) {
      chartStore.hydrateFromTabSnapshot(copy.projectSnapshot, copy.sessionState.selectedChordId);
    }
  }

  function handleCloseTab(e: MouseEvent, tabId: string) {
    e.stopPropagation();
    const nextTab = workspaceTabsStore.closeTab(tabId, chartStore.buildScratchpadProject());
    if (nextTab?.projectSnapshot) {
      chartStore.hydrateFromTabSnapshot(nextTab.projectSnapshot, nextTab.sessionState.selectedChordId);
      uiStore.setActiveView(nextTab.sessionState.viewMode);
    }
  }
</script>

<div class="tab-bar-strip" role="tablist" aria-label="Open chord charts">
  <div class="tabs-scroll">
    {#each workspaceTabsStore.tabs as tab (tab.tabId)}
      <div
        role="group"
        aria-label={tab.title}
        class={[
          'tab-item',
          workspaceTabsStore.activeTabId === tab.tabId && 'is-active',
          tab.isPinned && 'is-pinned'
        ]}
        draggable="true"
        ondragstart={() => (draggedTabId = tab.tabId)}
        ondragover={(e) => e.preventDefault()}
        ondrop={(e) => {
          e.preventDefault();
          if (draggedTabId) workspaceTabsStore.reorderTabs(draggedTabId, tab.tabId);
          draggedTabId = null;
        }}
        ondragend={() => (draggedTabId = null)}
      >
        <button
          type="button"
          role="tab"
          aria-selected={workspaceTabsStore.activeTabId === tab.tabId}
          class="tab-trigger"
          onclick={() => activateTab(tab)}
        >
          {#if tab.isPinned}
            <span class="tab-pin-dot" title="Pinned tab">●</span>
          {/if}
          <span class="tab-title">{tab.title}</span>
          {#if tab.isDirty}
            <span class="tab-dirty-dot" aria-label="Unsaved edits">•</span>
          {/if}
        </button>

        <button
          type="button"
          class="tab-action"
          aria-label={tab.isPinned ? `Unpin ${tab.title}` : `Pin ${tab.title}`}
          onclick={(e) => {
            e.stopPropagation();
            workspaceTabsStore.togglePinTab(tab.tabId);
          }}
        >
          {tab.isPinned ? '★' : '☆'}
        </button>

        {#if !tab.isPinned}
          <button
            type="button"
            class="tab-action"
            aria-label={`Close ${tab.title}`}
            onclick={(e) => handleCloseTab(e, tab.tabId)}
          >
            ×
          </button>
        {/if}
      </div>
    {/each}
  </div>

  <div class="tab-bar-controls">
    <button
      type="button"
      class="tab-add-btn"
      aria-label="Duplicate active tab"
      onclick={handleDuplicateActive}
    >
      Dup
    </button>
    <button
      type="button"
      class="tab-add-btn"
      aria-label="New chart tab"
      onclick={handleNewBlankTab}
    >
      +
    </button>
  </div>
</div>

<style>
  .tab-bar-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding-inline: var(--space-4);
    background-color: var(--surface-canvas);
    border-block-end: 1px solid var(--border-subtle);
  }

  .tabs-scroll {
    display: flex;
    align-items: center;
    gap: 4px;
    overflow-x: auto;
    padding-block: 4px;
    flex: 1;
    min-inline-size: 0;
  }

  .tab-item {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    max-inline-size: 220px;
    padding-inline: 8px 4px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background-color: transparent;
    color: var(--text-muted);
    flex-shrink: 0;
  }

  .tab-item:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .tab-item.is-active {
    background-color: var(--surface-card);
    border-color: var(--border-subtle);
    color: var(--text-primary);
  }

  .tab-trigger {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-block-size: 26px;
    padding: 0 2px;
    border: 0;
    background: transparent;
    font-size: var(--text-meta);
    font-weight: 500;
    min-inline-size: 0;
  }

  .tab-item.is-active .tab-trigger {
    font-weight: 600;
  }

  .tab-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-inline-size: 140px;
  }

  .tab-dirty-dot,
  .tab-pin-dot {
    font-size: 0.75rem;
    color: var(--color-accent);
  }

  .tab-action {
    min-inline-size: 20px;
    min-block-size: 20px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    font-size: 0.75rem;
    color: var(--text-muted);
    line-height: 1;
  }

  .tab-action:hover {
    background-color: var(--surface-hover);
    color: var(--text-primary);
  }

  .tab-bar-controls {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .tab-add-btn {
    min-inline-size: 26px;
    min-block-size: 26px;
    padding-inline: 6px;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    background-color: var(--surface-card);
    font-size: var(--text-micro);
    font-weight: 600;
    color: var(--text-secondary);
  }

  .tab-add-btn:hover {
    border-color: var(--border-strong);
    color: var(--text-primary);
  }

  @media print {
    .tab-bar-strip {
      display: none !important;
    }
  }
</style>

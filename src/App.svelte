<script lang="ts">
  import { onMount } from 'svelte';
  import AppShell from './lib/components/layout/AppShell.svelte';
  import { audioStore } from './lib/stores/audioStore.svelte';
  import { chartStore } from './lib/stores/chartStore.svelte';
  import { uiStore } from './lib/stores/uiStore.svelte';
  import { workspaceTabsStore } from './lib/workspace/workspaceTabsStore.svelte';

  onMount(() => {
    void chartStore.hydrateFromStorage();
  });

  function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      target.isContentEditable
    );
  }

  function handleKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      uiStore.toggleSearch();
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      uiStore.toggleFocusMode();
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 't') {
      e.preventDefault();
      workspaceTabsStore.updateActiveTabState(chartStore.project, {
        viewMode: uiStore.activeView,
        gridColumns: chartStore.project.settings.gridColumns,
        selectedChordId: chartStore.selectedChordId
      });
      void chartStore.createNewChart('Scratchpad');
      uiStore.setWorkspaceSurface('editor');
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'w') {
      e.preventDefault();
      if (workspaceTabsStore.activeTabId) {
        const nextTab = workspaceTabsStore.closeTab(
          workspaceTabsStore.activeTabId,
          chartStore.buildScratchpadProject()
        );
        if (nextTab?.projectSnapshot) {
          chartStore.hydrateFromTabSnapshot(
            nextTab.projectSnapshot,
            nextTab.sessionState.selectedChordId
          );
          uiStore.setActiveView(nextTab.sessionState.viewMode);
        }
      }
      return;
    }

    if ((e.metaKey || e.ctrlKey) && /^[1-9]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      const targetTab = workspaceTabsStore.tabs[idx];
      if (targetTab) {
        e.preventDefault();
        workspaceTabsStore.updateActiveTabState(chartStore.project, {
          viewMode: uiStore.activeView,
          gridColumns: chartStore.project.settings.gridColumns,
          selectedChordId: chartStore.selectedChordId
        });
        const switched = workspaceTabsStore.switchToTab(targetTab.tabId);
        if (switched?.projectSnapshot) {
          chartStore.hydrateFromTabSnapshot(
            switched.projectSnapshot,
            switched.sessionState.selectedChordId
          );
          uiStore.setActiveView(switched.sessionState.viewMode);
          uiStore.setWorkspaceSurface('editor');
        }
      }
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isEditableTarget(e.target)) {
      e.preventDefault();
      if (e.shiftKey) {
        chartStore.redo();
      } else {
        chartStore.undo();
      }
      return;
    }

    if (e.key === 'Escape' && uiStore.focusMode && !uiStore.searchOpen) {
      e.preventDefault();
      uiStore.setFocusMode(false);
      return;
    }

    if (isEditableTarget(e.target)) return;

    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      uiStore.openSearch();
      return;
    }

    if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      uiStore.toggleFocusMode();
      return;
    }

    if (e.key === 'ArrowRight' && uiStore.workspaceSurface === 'editor') {
      e.preventDefault();
      chartStore.moveSelectionBy(1);
      return;
    }

    if (e.key === 'ArrowLeft' && uiStore.workspaceSurface === 'editor') {
      e.preventDefault();
      chartStore.moveSelectionBy(-1);
      return;
    }

    if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      audioStore.togglePlay(
        () => chartStore.allChords,
        () => chartStore.project.meta.bpm,
        () => chartStore.project.settings.tuning,
        chartStore.selectedChordId
      );
    }
  }

  function handleStorage(e: StorageEvent) {
    if (e.key === 'lucille_color_scheme_v1' || e.key === 'lucille_theme_v1') {
      uiStore.syncFromStorage();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} onstorage={handleStorage} />

<AppShell />

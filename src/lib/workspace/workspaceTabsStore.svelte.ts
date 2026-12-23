import type { ChartProject, WorkspaceViewMode } from '../types/schema';

export interface TabSessionState {
  viewMode: WorkspaceViewMode;
  gridColumns: number;
  scrollTop: number;
  selectedChordId: string | null;
}

export interface WorkspaceTab {
  tabId: string;
  chartId: string | null;
  title: string;
  isDirty: boolean;
  isPinned: boolean;
  lastActiveAt: string;
  sessionState: TabSessionState;
  projectSnapshot?: ChartProject;
}

export interface WorkspaceTabsSnapshot {
  schemaVersion: '1.0.0';
  activeTabId: string | null;
  tabOrder: string[];
  tabs: WorkspaceTab[];
  updatedAt: string;
}

const TABS_STORAGE_KEY = 'lucille_workspace_tabs_v1';

function clonePlain<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function createDefaultTab(project: ChartProject, viewMode: WorkspaceViewMode = 'chord_view'): WorkspaceTab {
  const now = new Date().toISOString();
  return {
    tabId: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    chartId: project.meta.id,
    title: project.meta.title,
    isDirty: false,
    isPinned: false,
    lastActiveAt: now,
    sessionState: {
      viewMode,
      gridColumns: project.settings.gridColumns,
      scrollTop: 0,
      selectedChordId: project.sections[0]?.chords[0]?.id ?? null
    },
    projectSnapshot: clonePlain(project)
  };
}

function createWorkspaceTabsStore() {
  let tabs = $state<WorkspaceTab[]>([]);
  let activeTabId = $state<string | null>(null);
  let persistTimer: number | null = null;

  const activeTab = $derived(tabs.find((t) => t.tabId === activeTabId) ?? null);

  function saveSnapshotDebounced() {
    if (typeof window === 'undefined') return;
    if (persistTimer !== null) window.clearTimeout(persistTimer);
    persistTimer = window.setTimeout(() => {
      try {
        const snapshot: WorkspaceTabsSnapshot = {
          schemaVersion: '1.0.0',
          activeTabId,
          tabOrder: tabs.map((t) => t.tabId),
          tabs: clonePlain(tabs),
          updatedAt: new Date().toISOString()
        };
        localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // Ignore storage quota errors
      }
    }, 150);
  }

  function initWithProject(initialProject: ChartProject): WorkspaceTab {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(TABS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<WorkspaceTabsSnapshot>;
          if (Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
            tabs = parsed.tabs;
            activeTabId =
              parsed.activeTabId && tabs.some((t) => t.tabId === parsed.activeTabId)
                ? parsed.activeTabId
                : tabs[0].tabId;
            return tabs.find((t) => t.tabId === activeTabId) ?? tabs[0];
          }
        }
      } catch {
        // Ignore malformed cache
      }
    }

    const first = createDefaultTab(initialProject);
    tabs = [first];
    activeTabId = first.tabId;
    saveSnapshotDebounced();
    return first;
  }

  function updateActiveTabState(
    project: ChartProject,
    sessionPatch: Partial<TabSessionState>,
    markDirty = false
  ) {
    if (!activeTabId) return;
    tabs = tabs.map((tab) => {
      if (tab.tabId !== activeTabId) return tab;
      return {
        ...tab,
        chartId: project.meta.id,
        title: project.meta.title,
        isDirty: markDirty ? true : tab.isDirty,
        lastActiveAt: new Date().toISOString(),
        sessionState: { ...tab.sessionState, ...sessionPatch },
        projectSnapshot: clonePlain(project)
      };
    });
    saveSnapshotDebounced();
  }

  function markActiveClean() {
    if (!activeTabId) return;
    tabs = tabs.map((t) => (t.tabId === activeTabId ? { ...t, isDirty: false } : t));
    saveSnapshotDebounced();
  }

  function openProjectTab(
    project: ChartProject,
    viewMode: WorkspaceViewMode = 'chord_view',
    isDirty = false
  ): WorkspaceTab {
    const existing = tabs.find((t) => t.chartId === project.meta.id && !isDirty);
    if (existing) {
      activeTabId = existing.tabId;
      saveSnapshotDebounced();
      return existing;
    }

    const created = createDefaultTab(project, viewMode);
    created.isDirty = isDirty;
    tabs = [...tabs, created];
    activeTabId = created.tabId;
    saveSnapshotDebounced();
    return created;
  }

  function switchToTab(tabId: string): WorkspaceTab | null {
    const target = tabs.find((t) => t.tabId === tabId);
    if (!target) return null;
    activeTabId = tabId;
    target.lastActiveAt = new Date().toISOString();
    saveSnapshotDebounced();
    return target;
  }

  function duplicateTab(tabId: string, currentProject?: ChartProject): WorkspaceTab | null {
    const source = tabs.find((t) => t.tabId === tabId);
    if (!source) return null;
    const baseProj = clonePlain(
      (tabId === activeTabId && currentProject) || source.projectSnapshot
    );
    if (!baseProj) return null;

    baseProj.meta.id = `proj-copy-${Date.now()}`;
    baseProj.meta.title = `${baseProj.meta.title} (Copy)`;

    const copy = createDefaultTab(baseProj, source.sessionState.viewMode);
    copy.chartId = null;
    copy.isDirty = true;
    const idx = tabs.findIndex((t) => t.tabId === tabId);
    const next = [...tabs];
    next.splice(idx + 1, 0, copy);
    tabs = next;
    activeTabId = copy.tabId;
    saveSnapshotDebounced();
    return copy;
  }

  function togglePinTab(tabId: string) {
    tabs = tabs.map((t) => (t.tabId === tabId ? { ...t, isPinned: !t.isPinned } : t));
    saveSnapshotDebounced();
  }

  function closeTab(tabId: string, fallbackProject?: ChartProject): WorkspaceTab | null {
    const idx = tabs.findIndex((t) => t.tabId === tabId);
    if (idx === -1) return activeTab;
    if (tabs[idx].isPinned) return activeTab;

    const remaining = tabs.filter((t) => t.tabId !== tabId);
    if (remaining.length === 0 && fallbackProject) {
      const fresh = createDefaultTab(fallbackProject);
      fresh.chartId = null;
      tabs = [fresh];
      activeTabId = fresh.tabId;
      saveSnapshotDebounced();
      return fresh;
    }

    tabs = remaining;
    if (activeTabId === tabId) {
      const nextIdx = Math.min(idx, remaining.length - 1);
      activeTabId = remaining[nextIdx]?.tabId ?? null;
    }
    saveSnapshotDebounced();
    return tabs.find((t) => t.tabId === activeTabId) ?? null;
  }

  function closeOtherTabs(keepTabId: string): WorkspaceTab | null {
    const remaining = tabs.filter((t) => t.tabId === keepTabId || t.isPinned);
    if (remaining.length === 0) return activeTab;
    tabs = remaining;
    if (!remaining.some((t) => t.tabId === activeTabId)) {
      activeTabId = keepTabId;
    }
    saveSnapshotDebounced();
    return tabs.find((t) => t.tabId === activeTabId) ?? null;
  }

  function syncProjectTitleOnTabs(projectId: string, title: string) {
    let changed = false;
    tabs = tabs.map((t) => {
      if (t.chartId !== projectId) return t;
      changed = true;
      return {
        ...t,
        title,
        projectSnapshot: t.projectSnapshot
          ? { ...t.projectSnapshot, meta: { ...t.projectSnapshot.meta, title } }
          : undefined
      };
    });
    if (changed) saveSnapshotDebounced();
  }

  function reorderTabs(fromTabId: string, toTabId: string) {
    if (fromTabId === toTabId) return;
    const fromIdx = tabs.findIndex((t) => t.tabId === fromTabId);
    const toIdx = tabs.findIndex((t) => t.tabId === toTabId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...tabs];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    tabs = next;
    saveSnapshotDebounced();
  }

  return {
    get tabs() { return tabs; },
    get activeTabId() { return activeTabId; },
    get activeTab() { return activeTab; },
    initWithProject,
    updateActiveTabState,
    markActiveClean,
    openProjectTab,
    switchToTab,
    duplicateTab,
    togglePinTab,
    closeTab,
    closeOtherTabs,
    syncProjectTitleOnTabs,
    reorderTabs
  };
}

export const workspaceTabsStore = createWorkspaceTabsStore();

import { storageAdapter } from '../engine/storageAdapter';
import type {
  ChartProject,
  FolderRecord,
  ProjectMetadata,
  SmartViewId
} from '../types/schema';

export type LibrarySortField = 'updatedAt' | 'title' | 'artist' | 'key' | 'bpm';
export type SortDirection = 'asc' | 'desc';

const FILTER_PREFS_KEY = 'lucille_library_filters_v1';

export const INITIAL_FOLDERS: FolderRecord[] = [
  { id: 'folder-standards', name: 'Standards', createdAt: '2026-12-23T08:00:00Z', sortOrder: 1 },
  { id: 'folder-originals', name: 'Originals', createdAt: '2026-12-23T08:00:00Z', sortOrder: 2 },
  { id: 'folder-practice', name: 'Practice', createdAt: '2026-12-23T08:00:00Z', sortOrder: 3 }
];

export const INITIAL_PROJECTS: ProjectMetadata[] = [
  {
    id: 'proj-autumn-leaves',
    title: 'Autumn Leaves (A Section)',
    artist: 'Joseph Kosma',
    key: 'G minor',
    bpm: 120,
    timeSignature: '4/4',
    tuningPreset: 'standard',
    folderId: 'folder-standards',
    tags: ['jazz', 'ii-V-I'],
    pinned: true,
    chordCount: 8,
    sectionCount: 2,
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-23T11:30:00Z',
    lastOpenedAt: '2026-12-23T12:00:00Z'
  },
  {
    id: 'proj-bb-major-251',
    title: 'Bb Major ii–V–I–IV',
    artist: 'Warmup Cadence',
    key: 'Bb major',
    bpm: 110,
    timeSignature: '4/4',
    tuningPreset: 'standard',
    folderId: 'folder-practice',
    tags: ['jazz', 'ii-V-I', 'barry-harris'],
    pinned: true,
    chordCount: 4,
    sectionCount: 1,
    createdAt: '2026-12-21T09:00:00Z',
    updatedAt: '2026-12-23T10:15:00Z',
    lastOpenedAt: '2026-12-23T10:15:00Z'
  },
  {
    id: 'proj-bossa-sketch',
    title: 'Bossa Sketch in C',
    artist: 'Original',
    key: 'C major',
    bpm: 124,
    timeSignature: '4/4',
    tuningPreset: 'standard',
    folderId: 'folder-originals',
    tags: ['bossa', 'gig-set'],
    pinned: false,
    chordCount: 4,
    sectionCount: 1,
    createdAt: '2026-12-19T14:00:00Z',
    updatedAt: '2026-12-22T18:20:00Z',
    lastOpenedAt: '2026-12-22T18:20:00Z'
  },
  {
    id: 'proj-drop-d-folk',
    title: 'Drop D Modal Etude',
    artist: 'Study',
    key: 'D minor',
    bpm: 96,
    timeSignature: '3/4',
    tuningPreset: 'drop_d',
    folderId: null,
    tags: ['drop-d'],
    pinned: false,
    chordCount: 4,
    sectionCount: 1,
    createdAt: '2026-12-18T11:00:00Z',
    updatedAt: '2026-12-21T16:40:00Z',
    lastOpenedAt: '2026-12-21T16:40:00Z'
  }
];

interface PersistedFilterPrefs {
  activeFolderId: SmartViewId | string;
  selectedTags: string[];
  tagMatchMode: 'all' | 'any';
  sortBy: LibrarySortField;
  sortDirection: SortDirection;
}

function loadFilterPrefs(): PersistedFilterPrefs {
  const defaults: PersistedFilterPrefs = {
    activeFolderId: 'all',
    selectedTags: [],
    tagMatchMode: 'all',
    sortBy: 'updatedAt',
    sortDirection: 'desc'
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(FILTER_PREFS_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<PersistedFilterPrefs>) };
  } catch {
    return defaults;
  }
}

function createLibraryStore() {
  const prefs = loadFilterPrefs();

  let folders = $state<FolderRecord[]>(INITIAL_FOLDERS);
  let projects = $state<ProjectMetadata[]>(INITIAL_PROJECTS);
  let activeFolderId = $state<SmartViewId | string>(prefs.activeFolderId);
  let selectedTags = $state<string[]>(prefs.selectedTags);
  let tagMatchMode = $state<'all' | 'any'>(prefs.tagMatchMode);
  let searchQuery = $state('');
  let sortBy = $state<LibrarySortField>(prefs.sortBy);
  let sortDirection = $state<SortDirection>(prefs.sortDirection);
  let hydrated = $state(false);

  let saveTimer: number | null = null;

  function persistFilterPrefs() {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedFilterPrefs = {
        activeFolderId,
        selectedTags,
        tagMatchMode,
        sortBy,
        sortDirection
      };
      localStorage.setItem(FILTER_PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  function scheduleSaveIndex() {
    if (typeof window === 'undefined') {
      void storageAdapter.saveLibraryIndex({ folders, projects });
      return;
    }
    if (saveTimer !== null) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      void storageAdapter.saveLibraryIndex({ folders, projects });
    }, 120);
  }

  async function hydrateFromStorage(): Promise<void> {
    const snapshot = await storageAdapter.loadLibraryIndex();
    if (snapshot && Array.isArray(snapshot.projects) && snapshot.projects.length > 0) {
      folders = snapshot.folders ?? INITIAL_FOLDERS;
      projects = snapshot.projects;
    } else {
      await storageAdapter.saveLibraryIndex({ folders, projects });
    }
    hydrated = true;
  }

  const allTags = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const project of projects) {
      for (const tag of project.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  });

  const recentProjects = $derived.by(() =>
    [...projects].sort((a, b) => (b.lastOpenedAt || b.updatedAt).localeCompare(a.lastOpenedAt || a.updatedAt))
  );

  const smartCounts = $derived({
    all: projects.length,
    pinned: projects.filter((p) => p.pinned).length,
    recent: Math.min(projects.length, 5),
    unfiled: projects.filter((p) => p.folderId === null).length
  });

  const folderCounts = $derived.by(() => {
    const map: Record<string, number> = {};
    for (const folder of folders) {
      map[folder.id] = projects.filter((p) => p.folderId === folder.id).length;
    }
    return map;
  });

  const filteredProjects = $derived.by(() => {
    const list = projects.filter((project) => {
      if (activeFolderId === 'pinned' && !project.pinned) return false;
      if (activeFolderId === 'unfiled' && project.folderId !== null) return false;
      if (
        activeFolderId !== 'all' &&
        activeFolderId !== 'pinned' &&
        activeFolderId !== 'recent' &&
        activeFolderId !== 'unfiled' &&
        project.folderId !== activeFolderId
      ) {
        return false;
      }

      if (selectedTags.length > 0) {
        if (tagMatchMode === 'all') {
          if (!selectedTags.every((t) => project.tags.includes(t))) return false;
        } else {
          if (!selectedTags.some((t) => project.tags.includes(t))) return false;
        }
      }

      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const folderName = folders.find((f) => f.id === project.folderId)?.name ?? '';
        const hay = `${project.title} ${project.artist ?? ''} ${project.key ?? ''} ${folderName} ${project.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const dir = sortDirection === 'asc' ? 1 : -1;
    const sorted = [...list].sort((a, b) => {
      // Pinned items sort first when viewing Recent or default Updated
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;

      if (sortBy === 'bpm') {
        return ((a.bpm ?? 0) - (b.bpm ?? 0)) * dir;
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title) * dir;
      }
      if (sortBy === 'artist') {
        return (a.artist ?? '').localeCompare(b.artist ?? '') * dir;
      }
      if (sortBy === 'key') {
        return (a.key ?? '').localeCompare(b.key ?? '') * dir;
      }
      return a.updatedAt.localeCompare(b.updatedAt) * dir;
    });

    return activeFolderId === 'recent' ? sorted.slice(0, 5) : sorted;
  });

  function setActiveFolder(id: SmartViewId | string) {
    activeFolderId = id;
    persistFilterPrefs();
  }

  function toggleTag(tag: string) {
    if (selectedTags.includes(tag)) {
      selectedTags = selectedTags.filter((t) => t !== tag);
    } else {
      selectedTags = [...selectedTags, tag];
    }
    persistFilterPrefs();
  }

  function toggleTagMatchMode() {
    tagMatchMode = tagMatchMode === 'all' ? 'any' : 'all';
    persistFilterPrefs();
  }

  function clearTagFilters() {
    selectedTags = [];
    persistFilterPrefs();
  }

  function setSort(field: LibrarySortField) {
    if (sortBy === field) {
      sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      sortBy = field;
      sortDirection = field === 'updatedAt' || field === 'bpm' ? 'desc' : 'asc';
    }
    persistFilterPrefs();
  }

  function createFolder(name: string) {
    const clean = name.trim();
    if (!clean) return;
    const id = `folder-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    folders = [
      ...folders,
      {
        id,
        name: clean,
        createdAt: new Date().toISOString(),
        sortOrder: folders.length + 1
      }
    ];
    scheduleSaveIndex();
  }

  function renameFolder(folderId: string, name: string) {
    const clean = name.trim();
    if (!clean) return;
    folders = folders.map((f) => (f.id === folderId ? { ...f, name: clean } : f));
    scheduleSaveIndex();
  }

  function renameProject(projectId: string, title: string) {
    const clean = title.trim();
    if (!clean) return;
    const now = new Date().toISOString();
    projects = projects.map((p) =>
      p.id === projectId ? { ...p, title: clean, updatedAt: now } : p
    );
    scheduleSaveIndex();
  }

  function setProjectTags(projectId: string, tags: string[]) {
    const normalized = Array.from(
      new Set(tags.map((t) => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean))
    );
    projects = projects.map((p) =>
      p.id === projectId ? { ...p, tags: normalized, updatedAt: new Date().toISOString() } : p
    );
    scheduleSaveIndex();
  }

  function deleteFolder(folderId: string) {
    // Non-destructive: unassign charts to Unfiled
    folders = folders.filter((f) => f.id !== folderId);
    projects = projects.map((p) => (p.folderId === folderId ? { ...p, folderId: null } : p));
    if (activeFolderId === folderId) {
      activeFolderId = 'all';
      persistFilterPrefs();
    }
    scheduleSaveIndex();
  }

  function togglePin(projectId: string) {
    projects = projects.map((p) =>
      p.id === projectId ? { ...p, pinned: !p.pinned } : p
    );
    scheduleSaveIndex();
  }

  function moveToFolder(projectId: string, folderId: string | null) {
    projects = projects.map((p) =>
      p.id === projectId ? { ...p, folderId, updatedAt: new Date().toISOString() } : p
    );
    scheduleSaveIndex();
  }

  function addTagToProject(projectId: string, rawTag: string) {
    const clean = rawTag.trim().replace(/^#/, '').toLowerCase();
    if (!clean) return;
    projects = projects.map((p) => {
      if (p.id !== projectId || p.tags.includes(clean)) return p;
      return { ...p, tags: [...p.tags, clean], updatedAt: new Date().toISOString() };
    });
    scheduleSaveIndex();
  }

  function removeTagFromProject(projectId: string, tag: string) {
    projects = projects.map((p) => {
      if (p.id !== projectId) return p;
      return { ...p, tags: p.tags.filter((t) => t !== tag) };
    });
    scheduleSaveIndex();
  }

  async function duplicateProject(projectId: string): Promise<string | null> {
    const sourceMeta = projects.find((p) => p.id === projectId);
    if (!sourceMeta) return null;

    const now = new Date().toISOString();
    const newId = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const copyMeta: ProjectMetadata = {
      ...sourceMeta,
      id: newId,
      title: `${sourceMeta.title} (Copy)`,
      pinned: false,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now
    };

    const existingChart = await storageAdapter.loadChart(projectId);
    if (existingChart) {
      const cloned: ChartProject = {
        ...JSON.parse(JSON.stringify(existingChart)),
        meta: {
          ...existingChart.meta,
          id: newId,
          title: copyMeta.title,
          createdAt: now,
          updatedAt: now
        }
      };
      await storageAdapter.saveChart(cloned);
    }

    projects = [copyMeta, ...projects];
    scheduleSaveIndex();
    return newId;
  }

  async function deleteProject(projectId: string): Promise<void> {
    projects = projects.filter((p) => p.id !== projectId);
    await storageAdapter.deleteChart(projectId);
    scheduleSaveIndex();
  }

  function upsertProjectFromChart(
    chart: ChartProject,
    extra?: { folderId?: string | null; tags?: string[]; pinned?: boolean }
  ) {
    const chordCount = chart.sections.reduce((sum, s) => sum + s.chords.length, 0);
    const existing = projects.find((p) => p.id === chart.meta.id);
    const now = new Date().toISOString();

    if (existing) {
      projects = projects.map((p) =>
        p.id === chart.meta.id
          ? {
              ...p,
              title: chart.meta.title,
              artist: chart.meta.artist,
              key: chart.meta.key,
              bpm: chart.meta.bpm,
              timeSignature: chart.meta.timeSignature,
              tuningPreset: chart.settings.tuningPreset,
              chordCount,
              sectionCount: chart.sections.length,
              updatedAt: chart.meta.updatedAt || now,
              lastOpenedAt: now,
              ...(extra?.folderId !== undefined ? { folderId: extra.folderId } : {}),
              ...(extra?.tags !== undefined ? { tags: extra.tags } : {}),
              ...(extra?.pinned !== undefined ? { pinned: extra.pinned } : {})
            }
          : p
      );
    } else {
      const created: ProjectMetadata = {
        id: chart.meta.id,
        title: chart.meta.title,
        artist: chart.meta.artist,
        key: chart.meta.key,
        bpm: chart.meta.bpm,
        timeSignature: chart.meta.timeSignature,
        tuningPreset: chart.settings.tuningPreset,
        folderId: extra?.folderId ?? null,
        tags: extra?.tags ?? [],
        pinned: extra?.pinned ?? false,
        chordCount,
        sectionCount: chart.sections.length,
        createdAt: chart.meta.createdAt || now,
        updatedAt: chart.meta.updatedAt || now,
        lastOpenedAt: now
      };
      projects = [created, ...projects];
    }

    scheduleSaveIndex();
  }

  function setSearchQuery(query: string) {
    searchQuery = query;
  }

  return {
    get folders() { return folders; },
    get projects() { return projects; },
    get filteredProjects() { return filteredProjects; },
    get allTags() { return allTags; },
    get recentProjects() { return recentProjects; },
    get smartCounts() { return smartCounts; },
    get folderCounts() { return folderCounts; },
    get activeFolderId() { return activeFolderId; },
    get selectedTags() { return selectedTags; },
    get tagMatchMode() { return tagMatchMode; },
    get searchQuery() { return searchQuery; },
    get sortBy() { return sortBy; },
    get sortDirection() { return sortDirection; },
    get hydrated() { return hydrated; },
    hydrateFromStorage,
    setActiveFolder,
    toggleTag,
    toggleTagMatchMode,
    clearTagFilters,
    setSort,
    createFolder,
    renameFolder,
    deleteFolder,
    renameProject,
    setProjectTags,
    togglePin,
    moveToFolder,
    addTagToProject,
    removeTagFromProject,
    duplicateProject,
    deleteProject,
    upsertProjectFromChart,
    setSearchQuery
  };
}

export const libraryStore = createLibraryStore();

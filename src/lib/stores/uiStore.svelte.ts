import type {
  InspectorTab,
  LibraryLayoutMode,
  ThemePreference,
  WorkspaceViewMode
} from '../types/schema';

const SCHEME_STORAGE_KEY = 'lucille_color_scheme_v1';
const THEME_STORAGE_KEY = 'lucille_theme_v1';
const GLASS_STORAGE_KEY = 'lucille_glass_v1';
const UI_PREFS_STORAGE_KEY = 'lucille_ui_prefs_v1';

export type WorkspaceSurface = 'editor' | 'library';
export type ProjectModalMode = 'create' | 'edit';
export type MobileNavTab = 'chart' | 'theory' | 'paste' | 'tuner';

export interface InlineComposerRequest {
  sectionId: string;
  insertAt?: number;
  nonce: number;
}

interface PersistedUiPrefs {
  cardDensity: 'comfortable' | 'compact';
  showRomanNumerals: boolean;
  showSecondaryBadges: boolean;
  activeView: WorkspaceViewMode;
  libraryLayout: LibraryLayoutMode;
}

const VALID_THEMES: ReadonlySet<string> = new Set([
  'lucille',
  'warm-paper',
  'acoustic-daylight',
  'studio-dark',
  'sunburst-vintage'
]);

function getInitialTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'lucille';
  try {
    const customTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (customTheme && VALID_THEMES.has(customTheme)) {
      return customTheme as ThemePreference;
    }
    if (customTheme === 'midnight-stage') return 'lucille';
  } catch {
    // Ignore storage access failures in restricted contexts
  }
  return 'lucille';
}

function getInitialGlass(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(GLASS_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function applyGlassToDocument(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.glass = enabled ? 'true' : 'false';
  try {
    localStorage.setItem(GLASS_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

function getInitialPrefs(): PersistedUiPrefs {
  const defaults: PersistedUiPrefs = {
    cardDensity: 'comfortable',
    showRomanNumerals: true,
    showSecondaryBadges: false,
    activeView: 'chord_view',
    libraryLayout: 'grid'
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedUiPrefs>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

function applyThemeToDocument(theme: ThemePreference): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="color-scheme"]');
  const root = document.documentElement;
  const baseScheme =
    theme === 'warm-paper' || theme === 'acoustic-daylight' ? 'light' : 'dark';
  meta?.setAttribute('content', baseScheme);
  root.dataset.theme = theme;
  try {
    localStorage.setItem(SCHEME_STORAGE_KEY, baseScheme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

function createUiStore() {
  const initialPrefs = getInitialPrefs();
  const isWideDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1200 : true;
  const initialTheme = getInitialTheme();
  const initialGlass = getInitialGlass();
  applyThemeToDocument(initialTheme);
  applyGlassToDocument(initialGlass);

  let sidebarOpen = $state(isWideDesktop);
  let focusMode = $state(false);
  let activeView = $state<WorkspaceViewMode>(initialPrefs.activeView);
  let libraryLayout = $state<LibraryLayoutMode>(initialPrefs.libraryLayout);
  let theme = $state<ThemePreference>(initialTheme);
  let glassEnabled = $state<boolean>(initialGlass);
  let inspectorTab = $state<InspectorTab>('none');
  let searchOpen = $state(false);
  let workspaceSurface = $state<WorkspaceSurface>('editor');
  let importExportOpen = $state(false);
  let tunerOpen = $state(false);
  let projectModalOpen = $state(false);
  let projectModalMode = $state<ProjectModalMode>('create');
  let projectModalDefaultFolderId = $state<string | null>(null);
  let inlineComposerRequest = $state<InlineComposerRequest | null>(null);
  let cardDensity = $state<'comfortable' | 'compact'>(initialPrefs.cardDensity);
  let showRomanNumerals = $state(initialPrefs.showRomanNumerals);
  let showSecondaryBadges = $state(initialPrefs.showSecondaryBadges);

  function persistPrefs() {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedUiPrefs = {
        cardDensity,
        showRomanNumerals,
        showSecondaryBadges,
        activeView,
        libraryLayout
      };
      localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  function setTheme(next: ThemePreference) {
    theme = next;
    applyThemeToDocument(next);
  }

  function toggleGlass() {
    glassEnabled = !glassEnabled;
    applyGlassToDocument(glassEnabled);
  }

  function cycleLightDark() {
    const isLight = theme === 'warm-paper' || theme === 'acoustic-daylight';
    setTheme(isLight ? 'lucille' : 'warm-paper');
  }

  function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
  }

  function setSidebarOpen(open: boolean) {
    sidebarOpen = open;
  }

  function toggleFocusMode() {
    focusMode = !focusMode;
  }

  function setFocusMode(enabled: boolean) {
    focusMode = enabled;
  }

  function setActiveView(view: WorkspaceViewMode) {
    activeView = view;
    persistPrefs();
  }

  function setLibraryLayout(layout: LibraryLayoutMode) {
    libraryLayout = layout;
    persistPrefs();
  }

  function setInspectorTab(tab: InspectorTab) {
    inspectorTab = inspectorTab === tab ? 'none' : tab;
  }

  function openSearch() {
    searchOpen = true;
  }

  function closeSearch() {
    searchOpen = false;
  }

  function toggleSearch() {
    searchOpen = !searchOpen;
  }

  function setWorkspaceSurface(surface: WorkspaceSurface) {
    workspaceSurface = surface;
  }

  function openImportExport() {
    importExportOpen = true;
  }

  function closeImportExport() {
    importExportOpen = false;
  }

  function openTuner() {
    tunerOpen = true;
  }

  function closeTuner() {
    tunerOpen = false;
  }

  function openNewProjectModal(defaultFolderId: string | null = null) {
    projectModalMode = 'create';
    projectModalDefaultFolderId = defaultFolderId;
    projectModalOpen = true;
  }

  function openEditProjectModal() {
    projectModalMode = 'edit';
    projectModalDefaultFolderId = null;
    projectModalOpen = true;
  }

  function closeProjectModal() {
    projectModalOpen = false;
  }

  function requestAddChord(sectionId: string, insertAt?: number) {
    inlineComposerRequest = { sectionId, insertAt, nonce: Date.now() };
  }

  function clearAddChordRequest() {
    inlineComposerRequest = null;
  }

  function toggleRomanNumerals() {
    showRomanNumerals = !showRomanNumerals;
    persistPrefs();
  }

  function setCardDensity(density: 'comfortable' | 'compact') {
    cardDensity = density;
    persistPrefs();
  }

  function syncFromStorage() {
    theme = getInitialTheme();
    applyThemeToDocument(theme);
  }

  function selectMobileTab(tab: MobileNavTab) {
    if (tab === 'tuner') {
      tunerOpen = true;
      return;
    }
    tunerOpen = false;
    workspaceSurface = 'editor';
    if (tab === 'chart') {
      inspectorTab = 'none';
    } else if (tab === 'theory') {
      inspectorTab = 'theory';
    } else if (tab === 'paste') {
      inspectorTab = 'parser';
    }
  }

  return {
    get sidebarOpen() { return sidebarOpen; },
    get focusMode() { return focusMode; },
    get activeView() { return activeView; },
    get libraryLayout() { return libraryLayout; },
    get theme() { return theme; },
    get glassEnabled() { return glassEnabled; },
    get inspectorTab() { return inspectorTab; },
    get searchOpen() { return searchOpen; },
    get workspaceSurface() { return workspaceSurface; },
    get importExportOpen() { return importExportOpen; },
    get tunerOpen() { return tunerOpen; },
    get projectModalOpen() { return projectModalOpen; },
    get projectModalMode() { return projectModalMode; },
    get projectModalDefaultFolderId() { return projectModalDefaultFolderId; },
    get inlineComposerRequest() { return inlineComposerRequest; },
    get cardDensity() { return cardDensity; },
    get showRomanNumerals() { return showRomanNumerals; },
    get showSecondaryBadges() { return showSecondaryBadges; },
    get activeMobileTab(): MobileNavTab {
      if (tunerOpen) return 'tuner';
      if (inspectorTab === 'theory') return 'theory';
      if (inspectorTab === 'parser') return 'paste';
      return 'chart';
    },
    setTheme,
    toggleGlass,
    cycleLightDark,
    toggleSidebar,
    setSidebarOpen,
    toggleFocusMode,
    setFocusMode,
    setActiveView,
    setLibraryLayout,
    setInspectorTab,
    openSearch,
    closeSearch,
    toggleSearch,
    setWorkspaceSurface,
    openImportExport,
    closeImportExport,
    openTuner,
    closeTuner,
    openNewProjectModal,
    openEditProjectModal,
    closeProjectModal,
    requestAddChord,
    clearAddChordRequest,
    toggleRomanNumerals,
    setCardDensity,
    syncFromStorage,
    selectMobileTab
  };
}

export const uiStore = createUiStore();

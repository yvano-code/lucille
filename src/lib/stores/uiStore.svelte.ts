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
export type MobileNavTab = 'projects' | 'chart' | 'theory' | 'paste' | 'tuner';

const MOBILE_MEDIA_QUERY =
  '(max-width: 767px), ((max-width: 960px) and (max-height: 540px) and (pointer: coarse))';

const THEME_SURFACE_COLORS: Record<ThemePreference, string> = {
  lucille: '#100f13',
  'warm-paper': '#ebe3cf',
  'acoustic-daylight': '#f0f0ee',
  'studio-dark': '#191c21',
  'sunburst-vintage': '#211713'
};

export interface InlineComposerRequest {
  sectionId: string;
  insertAt?: number;
  nonce: number;
}

interface PersistedUiPrefs {
  cardDensity: 'comfortable' | 'compact';
  showRomanNumerals: boolean;
  showSecondaryBadges: boolean;
  fingerstyleEnabled: boolean;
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
    fingerstyleEnabled: false,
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
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const appleStatusMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  const root = document.documentElement;
  const baseScheme =
    theme === 'warm-paper' || theme === 'acoustic-daylight' ? 'light' : 'dark';
  meta?.setAttribute('content', baseScheme);
  themeColorMeta?.setAttribute('content', THEME_SURFACE_COLORS[theme] ?? '#100f13');
  appleStatusMeta?.setAttribute('content', baseScheme === 'light' ? 'default' : 'black');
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

  let isMobileViewport = $state(
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(MOBILE_MEDIA_QUERY).matches
      : false
  );
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const updateMobile = () => {
      isMobileViewport = mq.matches;
    };
    mq.addEventListener?.('change', updateMobile);
    window.addEventListener('resize', updateMobile, { passive: true });
  }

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
  let fingerstyleEnabled = $state(initialPrefs.fingerstyleEnabled);

  function persistPrefs() {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedUiPrefs = {
        cardDensity,
        showRomanNumerals,
        showSecondaryBadges,
        fingerstyleEnabled,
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
    searchOpen = false;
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

  function toggleFingerstyle() {
    fingerstyleEnabled = !fingerstyleEnabled;
    persistPrefs();
  }

  function setFingerstyleEnabled(enabled: boolean) {
    fingerstyleEnabled = enabled;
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
    searchOpen = false;
    sidebarOpen = false;
    if (tab === 'tuner') {
      tunerOpen = true;
      return;
    }
    tunerOpen = false;
    if (tab === 'projects') {
      inspectorTab = 'none';
      workspaceSurface = 'library';
      return;
    }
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
    get isMobileViewport() { return isMobileViewport; },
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
    get fingerstyleEnabled() { return fingerstyleEnabled; },
    get activeMobileTab(): MobileNavTab {
      if (tunerOpen) return 'tuner';
      if (inspectorTab === 'theory') return 'theory';
      if (inspectorTab === 'parser') return 'paste';
      if (workspaceSurface === 'library') return 'projects';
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
    toggleFingerstyle,
    setFingerstyleEnabled,
    setCardDensity,
    syncFromStorage,
    selectMobileTab
  };
}

export const uiStore = createUiStore();

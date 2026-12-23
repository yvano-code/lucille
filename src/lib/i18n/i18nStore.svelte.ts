export type AppLocale = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'pt-BR';
export type NotationSystem = 'anglo' | 'solfege' | 'german';

export const LOCALE_OPTIONS: { id: AppLocale; label: string }[] = [
  { id: 'en', label: 'EN' },
  { id: 'es', label: 'ES' },
  { id: 'fr', label: 'FR' },
  { id: 'de', label: 'DE' },
  { id: 'ja', label: 'JA' },
  { id: 'pt-BR', label: 'PT' }
];

const LOCALE_PREFS_KEY = 'lucille_locale_prefs';

interface LocalePrefs {
  locale: AppLocale;
  notationSystem: NotationSystem;
}

export const MESSAGES: Record<AppLocale, Record<string, string>> = {
  en: {
    searchPlaceholder: 'Search chords, progressions, songs, scales…',
    play: 'Play',
    pause: 'Pause',
    library: 'Library',
    harmony: 'Harmony',
    parser: 'Parser',
    tuner: 'Tuner',
    exportBtn: 'Export',
    smartViews: 'Smart Views',
    folders: 'Folders',
    tags: 'Tags',
    charts: 'Charts',
    allCharts: 'All Charts',
    pinned: 'Pinned',
    recent: 'Recent',
    unfiled: 'Unfiled',
    countIn: 'Count-in',
    loop: 'Loop',
    bass: 'Bass',
    groove: 'Groove',
    meter: 'Meter'
  },
  es: {
    searchPlaceholder: 'Buscar acordes o canciones…',
    play: 'Reproducir',
    pause: 'Pausar',
    library: 'Biblioteca',
    harmony: 'Armonía',
    parser: 'Analizador',
    tuner: 'Afinador',
    exportBtn: 'Exportar',
    smartViews: 'Vistas',
    folders: 'Carpetas',
    tags: 'Etiquetas',
    charts: 'Partituras',
    allCharts: 'Todas',
    pinned: 'Fijadas',
    recent: 'Recientes',
    unfiled: 'Sin carpeta',
    countIn: 'Cuenta',
    loop: 'Bucle',
    bass: 'Bajo',
    groove: 'Ritmo',
    meter: 'Compás'
  },
  fr: {
    searchPlaceholder: 'Rechercher accords ou morceaux…',
    play: 'Lire',
    pause: 'Pause',
    library: 'Bibliothèque',
    harmony: 'Harmonie',
    parser: 'Analyseur',
    tuner: 'Accordeur',
    exportBtn: 'Exporter',
    smartViews: 'Vues',
    folders: 'Dossiers',
    tags: 'Tags',
    charts: 'Grilles',
    allCharts: 'Toutes',
    pinned: 'Épinglées',
    recent: 'Récentes',
    unfiled: 'Non classées',
    countIn: 'Décompte',
    loop: 'Boucle',
    bass: 'Basse',
    groove: 'Groove',
    meter: 'Mesure'
  },
  de: {
    searchPlaceholder: 'Akkorde oder Songs suchen…',
    play: 'Abspielen',
    pause: 'Pause',
    library: 'Bibliothek',
    harmony: 'Harmonie',
    parser: 'Parser',
    tuner: 'Stimmgerät',
    exportBtn: 'Export',
    smartViews: 'Ansichten',
    folders: 'Ordner',
    tags: 'Tags',
    charts: 'Charts',
    allCharts: 'Alle',
    pinned: 'Angepinnt',
    recent: 'Zuletzt',
    unfiled: 'Ohne Ordner',
    countIn: 'Einzähler',
    loop: 'Schleife',
    bass: 'Bass',
    groove: 'Groove',
    meter: 'Taktart'
  },
  ja: {
    searchPlaceholder: 'コードや曲を検索…',
    play: '再生',
    pause: '一時停止',
    library: 'ライブラリ',
    harmony: 'ハーモニー',
    parser: 'パーサー',
    tuner: 'チューナー',
    exportBtn: '書き出し',
    smartViews: 'ビュー',
    folders: 'フォルダ',
    tags: 'タグ',
    charts: '譜面',
    allCharts: 'すべて',
    pinned: 'ピン留め',
    recent: '最近',
    unfiled: '未分類',
    countIn: 'カウント',
    loop: 'ループ',
    bass: 'ベース',
    groove: 'グルーヴ',
    meter: '拍子'
  },
  'pt-BR': {
    searchPlaceholder: 'Buscar acordes ou músicas…',
    play: 'Tocar',
    pause: 'Pausar',
    library: 'Biblioteca',
    harmony: 'Harmonia',
    parser: 'Analisador',
    tuner: 'Afinador',
    exportBtn: 'Exportar',
    smartViews: 'Visualizações',
    folders: 'Pastas',
    tags: 'Tags',
    charts: 'Cifras',
    allCharts: 'Todas',
    pinned: 'Fixadas',
    recent: 'Recentes',
    unfiled: 'Sem pasta',
    countIn: 'Contagem',
    loop: 'Loop',
    bass: 'Baixo',
    groove: 'Levada',
    meter: 'Compasso'
  }
};

const SOLFEGE_ROOTS: Record<string, string> = {
  C: 'Do',
  D: 'Ré',
  E: 'Mi',
  F: 'Fa',
  G: 'Sol',
  A: 'La',
  B: 'Si'
};

export function formatNoteDisplay(note: string, system: NotationSystem): string {
  if (system === 'anglo') return note;
  const match = note.match(/^([A-G])([#b]?)(.*)$/);
  if (!match) return note;
  const [, letter, acc, rest] = match;

  if (system === 'solfege') {
    const sol = SOLFEGE_ROOTS[letter] ?? letter;
    return `${sol}${acc}${rest}`;
  }

  if (letter === 'B') {
    if (acc === 'b') return `B${rest}`;
    if (!acc) return `H${rest}`;
  }
  return note;
}

export function formatChordSymbol(symbol: string, system: NotationSystem): string {
  if (system === 'anglo') return symbol;
  const parts = symbol.split('/');
  const main = formatNoteDisplay(parts[0], system);
  if (parts[1]) {
    return `${main}/${formatNoteDisplay(parts[1], system)}`;
  }
  return main;
}

function loadPrefs(): LocalePrefs {
  const defaults: LocalePrefs = { locale: 'en', notationSystem: 'anglo' };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(LOCALE_PREFS_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<LocalePrefs>) };
  } catch {
    return defaults;
  }
}

function createI18nStore() {
  const initial = loadPrefs();
  let locale = $state<AppLocale>(initial.locale);
  let notationSystem = $state<NotationSystem>(initial.notationSystem);

  function persist() {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          LOCALE_PREFS_KEY,
          JSON.stringify({ locale, notationSystem })
        );
      } catch {
        // Ignore storage errors
      }
    }
  }

  function setLocale(next: AppLocale) {
    locale = next;
    persist();
  }

  function setNotationSystem(next: NotationSystem) {
    notationSystem = next;
    persist();
  }

  function t(key: string): string {
    return MESSAGES[locale]?.[key] ?? MESSAGES.en[key] ?? key;
  }

  return {
    get locale() { return locale; },
    get notationSystem() { return notationSystem; },
    setLocale,
    setNotationSystem,
    t
  };
}

export const i18nStore = createI18nStore();

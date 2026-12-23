import type { ChartProject, FolderRecord, ProjectMetadata } from '../types/schema';

const DB_NAME = 'lucille_db';
const DB_VERSION = 1;
const STORE_CHARTS = 'charts';
const STORE_LIBRARY = 'library';
const LIBRARY_INDEX_KEY = 'index';
const FALLBACK_PREFIX = 'lucille_idb_fallback_';

export interface LibraryIndexSnapshot {
  folders: FolderRecord[];
  projects: ProjectMetadata[];
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

function toPlainClone<T>(value: T): T {
  // Strip Svelte 5 $state Proxies before IndexedDB structured clone
  return JSON.parse(JSON.stringify(value)) as T;
}

function openLucilleDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_CHARTS)) {
          db.createObjectStore(STORE_CHARTS);
        }
        if (!db.objectStoreNames.contains(STORE_LIBRARY)) {
          db.createObjectStore(STORE_LIBRARY);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openLucilleDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(`${FALLBACK_PREFIX}${storeName}_${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(storeName: string, key: string, value: T): Promise<void> {
  const plain = toPlainClone(value);
  const db = await openLucilleDb();
  if (!db) {
    try {
      localStorage.setItem(`${FALLBACK_PREFIX}${storeName}_${key}`, JSON.stringify(plain));
    } catch {
      // Ignore storage quota errors
    }
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.put(plain, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openLucilleDb();
  if (!db) {
    try {
      localStorage.removeItem(`${FALLBACK_PREFIX}${storeName}_${key}`);
    } catch {
      // Ignore
    }
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export const storageAdapter = {
  async loadLibraryIndex(): Promise<LibraryIndexSnapshot | null> {
    if (isTauriRuntime()) {
      try {
        const raw = await tauriInvoke<string | null>('load_library_index');
        return raw ? (JSON.parse(raw) as LibraryIndexSnapshot) : null;
      } catch {
        return null;
      }
    }
    return idbGet<LibraryIndexSnapshot>(STORE_LIBRARY, LIBRARY_INDEX_KEY);
  },

  async saveLibraryIndex(snapshot: LibraryIndexSnapshot): Promise<void> {
    if (isTauriRuntime()) {
      try {
        await tauriInvoke('save_library_index', {
          indexJson: JSON.stringify(toPlainClone(snapshot))
        });
        return;
      } catch {
        // Fall through on unexpected IPC error
      }
    }
    await idbPut(STORE_LIBRARY, LIBRARY_INDEX_KEY, snapshot);
  },

  async loadChart(chartId: string): Promise<ChartProject | null> {
    if (isTauriRuntime()) {
      try {
        const raw = await tauriInvoke<string | null>('load_chart', { chartId });
        return raw ? (JSON.parse(raw) as ChartProject) : null;
      } catch {
        return null;
      }
    }
    return idbGet<ChartProject>(STORE_CHARTS, chartId);
  },

  async saveChart(chart: ChartProject): Promise<void> {
    if (isTauriRuntime()) {
      try {
        await tauriInvoke('save_chart', {
          chartId: chart.meta.id,
          chartJson: JSON.stringify(toPlainClone(chart))
        });
        return;
      } catch {
        // Fall through on unexpected IPC error
      }
    }
    await idbPut(STORE_CHARTS, chart.meta.id, chart);
  },

  async deleteChart(chartId: string): Promise<void> {
    if (isTauriRuntime()) {
      try {
        await tauriInvoke('delete_chart', { chartId });
        return;
      } catch {
        // Fall through
      }
    }
    await idbDelete(STORE_CHARTS, chartId);
  }
};

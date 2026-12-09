import { useEffect, useState } from 'react';
import type { EfikHymn, EfikHymnBook } from '../../types/hymn';
import { buildSearchIndex, type HymnSearchEntry } from './hymnLogic';
import { apiRequest } from '../../services/apiClient';

interface LoadedHymnData {
  book: EfikHymnBook;
  hymns: EfikHymn[];
  byNumber: Map<number, EfikHymn>;
  searchIndex: HymnSearchEntry[];
}

const OVERRIDES_KEY = 'efik_hymns_admin_overrides';
const DELETED_KEY = 'efik_hymns_admin_deleted';

let baseBook: EfikHymnBook | null = null;
let cachedData: LoadedHymnData | null = null;
let pendingLoad: Promise<LoadedHymnData> | null = null;
const listeners = new Set<(data: LoadedHymnData) => void>();

function loadOverrides(): Record<number, EfikHymn> {
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<number, EfikHymn>) : {};
  } catch {
    return {};
  }
}

function saveOverrides(overrides: Record<number, EfikHymn>): void {
  try {
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // storage unavailable
  }
}

function loadDeleted(): number[] {
  try {
    const raw = localStorage.getItem(DELETED_KEY);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

function saveDeleted(deleted: number[]): void {
  try {
    localStorage.setItem(DELETED_KEY, JSON.stringify(deleted));
  } catch {
    // storage unavailable
  }
}

function buildLoadedData(book: EfikHymnBook): LoadedHymnData {
  const overrides = loadOverrides();
  const deletedSet = new Set(loadDeleted());
  const map = new Map<number, EfikHymn>();

  for (const h of book.hymns) {
    if (!deletedSet.has(h.number)) {
      map.set(h.number, overrides[h.number] ?? h);
    }
  }
  for (const [numStr, custom] of Object.entries(overrides)) {
    const num = Number(numStr);
    if (!deletedSet.has(num)) {
      map.set(num, custom);
    }
  }

  const hymns = Array.from(map.values()).sort((a, b) => a.number - b.number);
  const byNumber = new Map<number, EfikHymn>(hymns.map((h) => [h.number, h]));
  const searchIndex = buildSearchIndex(hymns);
  return {
    book: { ...book, totalHymns: hymns.length, hymns },
    hymns,
    byNumber,
    searchIndex,
  };
}

function notifyListeners(): void {
  if (!baseBook) return;
  cachedData = buildLoadedData(baseBook);
  listeners.forEach((fn) => fn(cachedData!));
}

/**
 * Lazily code-split and load `efik-hymns.json` once, then memoize the data,
 * lookup map, and search index for the lifetime of the session.
 */
export function loadEfikHymns(): Promise<LoadedHymnData> {
  if (cachedData) {
    return Promise.resolve(cachedData);
  }
  if (!pendingLoad) {
    pendingLoad = import('../../data/efik-hymns.json').then((mod) => {
      baseBook = (mod.default ?? mod) as EfikHymnBook;
      cachedData = buildLoadedData(baseBook);
      return cachedData;
    });
  }
  return pendingLoad;
}

export function getCachedEfikHymns(): LoadedHymnData | null {
  return cachedData;
}

/**
 * Save an admin hymn edit or new hymn: syncs with the backend API when
 * reachable and updates the local offline cache immediately.
 */
export async function saveAdminHymn(
  hymn: EfikHymn,
  isNew: boolean
): Promise<{ syncedToBackend: boolean }> {
  let syncedToBackend = false;
  try {
    if (isNew) {
      await apiRequest('/api/v1/hymns', {
        method: 'POST',
        body: JSON.stringify(hymn),
      });
    } else {
      await apiRequest(`/api/v1/hymns/${hymn.number}`, {
        method: 'PUT',
        body: JSON.stringify(hymn),
      });
    }
    syncedToBackend = true;
  } catch {
    // Backend may be offline — still persist locally so admin sees changes immediately
  }

  const overrides = loadOverrides();
  overrides[hymn.number] = hymn;
  saveOverrides(overrides);

  const deleted = loadDeleted().filter((n) => n !== hymn.number);
  saveDeleted(deleted);

  if (!baseBook) {
    await loadEfikHymns();
  }
  notifyListeners();
  return { syncedToBackend };
}

export async function deleteAdminHymn(
  number: number
): Promise<{ syncedToBackend: boolean }> {
  let syncedToBackend = false;
  try {
    await apiRequest(`/api/v1/hymns/${number}`, { method: 'DELETE' });
    syncedToBackend = true;
  } catch {
    // Offline fallback
  }

  const overrides = loadOverrides();
  delete overrides[number];
  saveOverrides(overrides);

  const deleted = Array.from(new Set([...loadDeleted(), number]));
  saveDeleted(deleted);

  if (!baseBook) {
    await loadEfikHymns();
  }
  notifyListeners();
  return { syncedToBackend };
}

/**
 * Canonical storage ID for a hymn number (matches existing string[] storage).
 * Also accepts legacy "hymn-125" IDs when parsing.
 */
export function toHymnStorageId(number: number): string {
  return String(number);
}

export function parseHymnNumber(idOrNumber: string | undefined): number | null {
  if (!idOrNumber) return null;
  const cleaned = idOrNumber.trim().replace(/^hymn-/i, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const num = parseInt(cleaned, 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function useEfikHymns() {
  const [data, setData] = useState<LoadedHymnData | null>(() => cachedData);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const listener = (next: LoadedHymnData) => setData(next);
    listeners.add(listener);

    let cancelled = false;
    if (!cachedData) {
      loadEfikHymns()
        .then((loaded) => {
          if (!cancelled) setData(loaded);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err : new Error('Failed to load hymns'));
          }
        });
    }

    return () => {
      cancelled = true;
      listeners.delete(listener);
    };
  }, []);

  return {
    book: data?.book ?? null,
    hymns: data?.hymns ?? [],
    byNumber: data?.byNumber ?? null,
    searchIndex: data?.searchIndex ?? [],
    loading: !data && !error,
    error,
  };
}

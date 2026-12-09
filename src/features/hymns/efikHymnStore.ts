import { useEffect, useState } from 'react';
import type { EfikHymn, EfikHymnBook } from '../../types/hymn';
import { buildSearchIndex, type HymnSearchEntry } from './hymnLogic';

interface LoadedHymnData {
  book: EfikHymnBook;
  hymns: EfikHymn[];
  byNumber: Map<number, EfikHymn>;
  searchIndex: HymnSearchEntry[];
}

let cachedData: LoadedHymnData | null = null;
let pendingLoad: Promise<LoadedHymnData> | null = null;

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
      const book = (mod.default ?? mod) as EfikHymnBook;
      const hymns = [...book.hymns].sort((a, b) => a.number - b.number);
      const byNumber = new Map<number, EfikHymn>(hymns.map((h) => [h.number, h]));
      const searchIndex = buildSearchIndex(hymns);
      cachedData = { book, hymns, byNumber, searchIndex };
      return cachedData;
    });
  }
  return pendingLoad;
}

export function getCachedEfikHymns(): LoadedHymnData | null {
  return cachedData;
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
    if (cachedData) return;
    let cancelled = false;
    loadEfikHymns()
      .then((loaded) => {
        if (!cancelled) setData(loaded);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err : new Error('Failed to load hymns'));
      });
    return () => {
      cancelled = true;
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

import type { EfikChorusBlock, EfikHymn, EfikVerseBlock } from '../../types/hymn.ts';

export interface HymnSearchEntry {
  hymn: EfikHymn;
  numberStr: string;
  normalizedTitle: string;
  lines: {
    raw: string;
    normalized: string;
    label: string;
  }[];
  allNormalizedText: string;
}

export interface EfikSearchResult {
  hymn: EfikHymn;
  score: number;
  matchType: 'exact-number' | 'number-prefix' | 'title' | 'lyrics';
  matchedSnippet?: string;
}

export type DisplayBlock =
  | {
      kind: 'part-heading';
      part: string;
      key: string;
    }
  | {
      kind: 'verse';
      verse: EfikVerseBlock;
      key: string;
    }
  | {
      kind: 'chorus';
      chorus: EfikChorusBlock;
      repeated: boolean;
      key: string;
    };

/**
 * Normalize Efik text for search:
 * - Lowercase
 * - Strip combining diacritics / accents (NFD)
 * - Map Efik special letters (ñ/ŋ, ọ, ẹ, ị, ụ) to ASCII base letters
 * - Normalize curly / typographic apostrophes (‘ ’ ʼ) to straight apostrophe (')
 * - Collapse whitespace
 */
export function normalizeSearchText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019\u02BC\u2032`]/g, "'")
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ñŋ]/g, 'n')
    .replace(/ọ/g, 'o')
    .replace(/ẹ/g, 'e')
    .replace(/ị/g, 'i')
    .replace(/ụ/g, 'u')
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Build a compact search index once from the hymn collection.
 */
export function buildSearchIndex(hymns: EfikHymn[]): HymnSearchEntry[] {
  return hymns.map((hymn) => {
    const normalizedTitle = normalizeSearchText(hymn.title);
    const lines: HymnSearchEntry['lines'] = [];

    for (const block of hymn.verses) {
      const label = block.type === 'chorus' ? 'Chorus' : `v${block.number}`;
      for (const raw of block.lines) {
        lines.push({
          raw,
          normalized: normalizeSearchText(raw),
          label,
        });
      }
    }

    const allNormalizedText = [normalizedTitle, ...lines.map((l) => l.normalized)].join(' ');

    return {
      hymn,
      numberStr: String(hymn.number),
      normalizedTitle,
      lines,
      allNormalizedText,
    };
  });
}

/**
 * If the query is purely a hymn number (e.g. "125" or "008"), return that exact hymn.
 */
export function getExactNumberMatch(
  index: HymnSearchEntry[],
  rawQuery: string
): EfikHymn | undefined {
  const trimmed = rawQuery.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const num = parseInt(trimmed, 10);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return index.find((entry) => entry.hymn.number === num)?.hymn;
}

/**
 * Search the memoized hymn index by number, title, or verse/chorus lines.
 */
export function searchEfikHymns(
  index: HymnSearchEntry[],
  rawQuery: string
): EfikSearchResult[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const isPureNumber = /^\d+$/.test(trimmed);
  const parsedNumber = isPureNumber ? parseInt(trimmed, 10) : NaN;
  const normalizedQuery = normalizeSearchText(trimmed);

  const results: EfikSearchResult[] = [];

  for (const entry of index) {
    if (isPureNumber) {
      if (entry.hymn.number === parsedNumber) {
        results.push({
          hymn: entry.hymn,
          score: 1000,
          matchType: 'exact-number',
        });
        continue;
      }
      if (entry.numberStr.startsWith(String(parsedNumber))) {
        results.push({
          hymn: entry.hymn,
          score: 700,
          matchType: 'number-prefix',
        });
        continue;
      }
      continue;
    }

    if (!normalizedQuery) continue;

    if (entry.normalizedTitle === normalizedQuery) {
      results.push({ hymn: entry.hymn, score: 500, matchType: 'title' });
      continue;
    }

    if (entry.normalizedTitle.startsWith(normalizedQuery)) {
      results.push({ hymn: entry.hymn, score: 400, matchType: 'title' });
      continue;
    }

    if (entry.normalizedTitle.includes(normalizedQuery)) {
      results.push({ hymn: entry.hymn, score: 300, matchType: 'title' });
      continue;
    }

    if (entry.allNormalizedText.includes(normalizedQuery)) {
      const matchedLine = entry.lines.find((line) => line.normalized.includes(normalizedQuery));
      results.push({
        hymn: entry.hymn,
        score: 200,
        matchType: 'lyrics',
        matchedSnippet: matchedLine
          ? `${matchedLine.label}: ${matchedLine.raw.trim()}`
          : undefined,
      });
    }
  }

  return results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.hymn.number - b.hymn.number;
  });
}

/**
 * Build the ordered list of display blocks for a hymn reader.
 * - Inserts part headings ("Akpa", "Udiana") when a hymn has parts.
 * - When `repeatChorus` is true and the hymn contains a chorus block, shows the
 *   chorus after every verse (without duplicating it if already present).
 * - When `repeatChorus` is false, renders verses and chorus strictly where they
 *   appear in the source data.
 */
export function buildHymnDisplayBlocks(
  hymn: EfikHymn,
  repeatChorus: boolean
): DisplayBlock[] {
  const blocks: DisplayBlock[] = [];
  const chorusBlock = hymn.verses.find(
    (b): b is EfikChorusBlock => b.type === 'chorus'
  );

  let currentPart: string | undefined;

  if (!repeatChorus || !chorusBlock) {
    hymn.verses.forEach((block, index) => {
      if (block.part && block.part !== currentPart) {
        currentPart = block.part;
        blocks.push({
          kind: 'part-heading',
          part: block.part,
          key: `part-${block.part}`,
        });
      }

      if (block.type === 'verse') {
        blocks.push({
          kind: 'verse',
          verse: block,
          key: `verse-${block.number}-${index}`,
        });
      } else {
        blocks.push({
          kind: 'chorus',
          chorus: block,
          repeated: false,
          key: `chorus-${index}`,
        });
      }
    });

    return blocks;
  }

  // repeatChorus === true and hymn has a chorus block:
  // Render each verse in order and place the chorus right after every verse.
  let hasShownPrimaryChorus = false;

  hymn.verses.forEach((block, index) => {
    if (block.type === 'chorus') {
      // Handled right after each verse so we never duplicate.
      return;
    }

    if (block.part && block.part !== currentPart) {
      currentPart = block.part;
      blocks.push({
        kind: 'part-heading',
        part: block.part,
        key: `part-${block.part}`,
      });
    }

    blocks.push({
      kind: 'verse',
      verse: block,
      key: `verse-${block.number}-${index}`,
    });

    blocks.push({
      kind: 'chorus',
      chorus: chorusBlock,
      repeated: hasShownPrimaryChorus,
      key: `chorus-after-v${block.number}-${index}`,
    });
    hasShownPrimaryChorus = true;
  });

  return blocks;
}

/**
 * Hymn 366 is a 23-line prose chant rendered as numbered lines rather than stanzas.
 */
export function isChantHymn(hymn: EfikHymn): boolean {
  return hymn.number === 366;
}

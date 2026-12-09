import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { EfikHymn } from '../../types/hymn.ts';
import {
  buildHymnDisplayBlocks,
  buildSearchIndex,
  getExactNumberMatch,
  isChantHymn,
  normalizeSearchText,
  searchEfikHymns,
} from './hymnLogic.ts';

const SAMPLE_HYMNS: EfikHymn[] = [
  {
    number: 8,
    title: 'Se obong etie k’ubong',
    hasChorus: true,
    parts: null,
    verses: [
      {
        type: 'verse',
        number: 1,
        lines: [
          'Se obong etie k’ubong',
          'Ye mme angel Esie;',
          'Ekanere obio Esie,',
          'Enyung eno Enye ubong',
        ],
      },
      {
        type: 'chorus',
        lines: [
          'Obong, ubong fo oyoho',
          'Heaven ye ererimbot;',
          'Yak ino Fi ubong, obong,',
          'Edisana Ete k’enyong.',
        ],
      },
      {
        type: 'verse',
        number: 2,
        lines: ['Enyong oyoho ye ubong,', 'Ye uwana iso Fo,'],
      },
      {
        type: 'verse',
        number: 3,
        lines: ['Nnyin mi ibehe fi Ete,', 'No nnyin eti spirit Fo'],
      },
    ],
  },
  {
    number: 16,
    title: 'Etoro obong, Edidem, ye Akwa Andibot',
    hasChorus: false,
    parts: ['Akpa', 'Udiana'],
    verses: [
      {
        type: 'verse',
        number: 1,
        part: 'Akpa',
        lines: ['Etoro obong, Edidem, ye Akwa Andibot,'],
      },
      {
        type: 'verse',
        number: 2,
        part: 'Akpa',
        lines: ['Etoro Obong, Ete, ye Akwa Andikara'],
      },
      {
        type: 'verse',
        number: 3,
        part: 'Udiana',
        lines: ['Etoro Obong emi anamde kpukpru nkpo'],
      },
    ],
  },
  {
    number: 125,
    title: 'Ñwed Ikwọ ke Efik',
    hasChorus: true,
    parts: null,
    verses: [
      {
        type: 'verse',
        number: 1,
        lines: ['Ñwed Ikwọ ke Efik', 'Ọbọñ ye Abasi nnyịn'],
      },
      {
        type: 'verse',
        number: 2,
        lines: ['Ẹtoro Enye ke nsinsi'],
      },
      {
        type: 'chorus',
        lines: ['Hallelujah, itoro enyene Fi'],
      },
    ],
  },
  {
    number: 366,
    title: 'Nnyin itoro Fi, O Abasi; nnyin imofiok ite Afo edi Obong',
    hasChorus: false,
    parts: null,
    verses: [
      {
        type: 'verse',
        number: 1,
        lines: ['Nnyin itoro Fi, O Abasi; nnyin imofiok ite Afo edi Obong.'],
      },
      {
        type: 'verse',
        number: 2,
        lines: ['Kpukpru ererimbot ekpono Fi, nsisnsi Ete.'],
      },
    ],
  },
];

describe('normalizeSearchText', () => {
  it('treats straight and curly apostrophes as identical', () => {
    assert.equal(
      normalizeSearchText("k'ubong"),
      normalizeSearchText('k’ubong')
    );
    assert.equal(
      normalizeSearchText('k‘ubong'),
      normalizeSearchText("k'ubong")
    );
  });

  it('ignores case and accents/diacritics including Efik characters', () => {
    assert.equal(normalizeSearchText('Ñwed Ikwọ'), 'nwed ikwo');
    assert.equal(normalizeSearchText('ỌBỌÑ ẸTORO'), 'obon etoro');
    assert.equal(normalizeSearchText('Édìsánà'), 'edisana');
  });
});

describe('searchEfikHymns & getExactNumberMatch', () => {
  const index = buildSearchIndex(SAMPLE_HYMNS);

  it('finds exact hymn by number', () => {
    const exact = getExactNumberMatch(index, '125');
    assert.equal(exact?.number, 125);

    const results = searchEfikHymns(index, '125');
    assert.equal(results.length, 1);
    assert.equal(results[0].hymn.number, 125);
    assert.equal(results[0].matchType, 'exact-number');
  });

  it('finds hymns by title text while normalizing apostrophes', () => {
    // Hymn 8 title uses curly apostrophe k’ubong; query uses straight k'ubong
    const results = searchEfikHymns(index, "k'ubong");
    assert.equal(results.length, 1);
    assert.equal(results[0].hymn.number, 8);
    assert.equal(results[0].matchType, 'title');
  });

  it('finds hymns by verse and chorus lines ignoring case and accents', () => {
    const verseResults = searchEfikHymns(index, 'uwana iso');
    assert.equal(verseResults.length, 1);
    assert.equal(verseResults[0].hymn.number, 8);
    assert.equal(verseResults[0].matchType, 'lyrics');
    assert.ok(verseResults[0].matchedSnippet?.includes('v2:'));

    const chorusResults = searchEfikHymns(index, 'HALLELUJAH');
    assert.equal(chorusResults.length, 1);
    assert.equal(chorusResults[0].hymn.number, 125);
    assert.ok(chorusResults[0].matchedSnippet?.startsWith('Chorus:'));

    const accentResults = searchEfikHymns(index, 'obon ye abasi');
    assert.equal(accentResults.length, 1);
    assert.equal(accentResults[0].hymn.number, 125);
  });

  it('returns empty results for non-matching or blank queries', () => {
    assert.deepEqual(searchEfikHymns(index, '   '), []);
    assert.deepEqual(searchEfikHymns(index, 'zzzznotfound'), []);
    assert.equal(getExactNumberMatch(index, '999'), undefined);
  });
});

describe('buildHymnDisplayBlocks (chorus repeat & parts)', () => {
  it('repeats chorus after every verse when repeatChorus is true without duplicating', () => {
    const hymn8 = SAMPLE_HYMNS[0];
    const blocks = buildHymnDisplayBlocks(hymn8, true);

    assert.deepEqual(
      blocks.map((b) => (b.kind === 'verse' ? `v${b.verse.number}` : b.kind)),
      ['v1', 'chorus', 'v2', 'chorus', 'v3', 'chorus']
    );
  });

  it('shows chorus only where it appears in the data when repeatChorus is false', () => {
    const hymn8 = SAMPLE_HYMNS[0];
    const blocks = buildHymnDisplayBlocks(hymn8, false);

    assert.deepEqual(
      blocks.map((b) => (b.kind === 'verse' ? `v${b.verse.number}` : b.kind)),
      ['v1', 'chorus', 'v2', 'v3']
    );
  });

  it('repeats chorus after every verse even when chorus is at the end of the source data', () => {
    const hymn125 = SAMPLE_HYMNS[2];
    const blocksOn = buildHymnDisplayBlocks(hymn125, true);
    assert.deepEqual(
      blocksOn.map((b) => (b.kind === 'verse' ? `v${b.verse.number}` : b.kind)),
      ['v1', 'chorus', 'v2', 'chorus']
    );

    const blocksOff = buildHymnDisplayBlocks(hymn125, false);
    assert.deepEqual(
      blocksOff.map((b) => (b.kind === 'verse' ? `v${b.verse.number}` : b.kind)),
      ['v1', 'v2', 'chorus']
    );
  });

  it('inserts part headings for hymns with Akpa / Udiana parts', () => {
    const hymn16 = SAMPLE_HYMNS[1];
    const blocks = buildHymnDisplayBlocks(hymn16, true);

    assert.deepEqual(
      blocks.map((b) =>
        b.kind === 'part-heading'
          ? `part:${b.part}`
          : b.kind === 'verse'
            ? `v${b.verse.number}`
            : b.kind
      ),
      ['part:Akpa', 'v1', 'v2', 'part:Udiana', 'v3']
    );
  });

  it('identifies Hymn 366 as a chant hymn', () => {
    assert.equal(isChantHymn(SAMPLE_HYMNS[3]), true);
    assert.equal(isChantHymn(SAMPLE_HYMNS[0]), false);
  });
});

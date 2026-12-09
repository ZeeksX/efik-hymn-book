export type EfikHymnBlock = EfikVerseBlock | EfikChorusBlock;

export interface EfikVerseBlock {
  type: 'verse';
  number: number;
  lines: string[];
  part?: string;
}

export interface EfikChorusBlock {
  type: 'chorus';
  lines: string[];
  part?: string;
}

export interface EfikHymn {
  number: number;
  title: string;
  hasChorus: boolean;
  parts: string[] | null;
  verses: EfikHymnBlock[];
}

export interface EfikHymnBook {
  title: string;
  language: string;
  totalHymns: number;
  hymns: EfikHymn[];
}

export interface HymnVerse {
  number: number;
  lines: string[];
  englishLines?: string[];
  part?: string;
}

export interface Hymn {
  id: string;
  number: number;
  title: string;
  alternateTitle?: string;
  category: string;
  verses: HymnVerse[];
  chorus?: string[];
  englishChorus?: string[];
  hasChorus?: boolean;
  parts?: string[] | null;
  scripture?: {
    text: string;
    reference: string;
  };
  tags?: string[];
  meter?: string;
  tune?: string;
  key?: string;
  author?: string;
}

export type TextSize = 'sm' | 'md' | 'lg' | 'xl';
export type LineSpacing = 'compact' | 'normal' | 'relaxed';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface ReaderSettings {
  textSize: TextSize;
  lineSpacing: LineSpacing;
  repeatChorus: boolean;
  keepScreenAwake: boolean;
  serifLyrics: boolean;
  showVerseNumbers: boolean;
}

import type {
  BookDescriptionOrigin,
  BookReadingStatus,
  BookSourceMetadata,
  QuranDivisionType,
  QuranPassage,
  TranslationFootnote,
  TafsirCoverage,
} from '@muminbook/core';

export interface BookCatalogEntry {
  _id: string;
  uuid: string;
  order: number;
  label: string;
  author: string;
  coverColor: string;
  description: string;
  image: string;
  pageText: string;
  createdAt: string;
  sourceMetadata?: BookSourceMetadata;
  descriptionOrigin?: BookDescriptionOrigin;
  readingStatus?: BookReadingStatus;
}

export interface QuranDivision {
  uuid: number;
  totalAyat: number;
  number?: number;
  label?: string;
  transliteration?: string;
  name?: string;
  meaning?: string;
  revelationPlace?: string;
}

export interface QuranDivisionSelection {
  divisionType: QuranDivisionType;
  divisionNumber: number;
}

export interface Surah extends QuranDivision {
  _id: string;
  name: string;
  meaning: string;
  transliteration: string;
  revelationPlace: string;
}

export interface Juz extends QuranDivision {
  _id: string;
  name: string;
  transliteration: string;
}

export interface AyahContent {
  _id: string;
  uuid: number;
  surahId: string;
  surahStart: boolean;
  ayahNumber: number;
  passage?: QuranPassage;
  content: {
    text: string;
    footnotes?: TranslationFootnote[];
    tafsir?: TafsirCoverage;
    script?: 'indopak-nastaleeq';
  };
  words?: { position: number; text: string; char_type_name: 'word' | 'end' }[];
}

export type SourceAyahMarker = {
  text: string;
  fontSize: number;
  inlinePadding: number;
};

export interface ReadingParams {
  divisionType?: string;
  divisionNumber?: number;
  category?: string;
  afterUuid?: number;
  beforeUuid?: number;
  context?: 'true';
  atUuid?: number;
  limit?: number;
}

export interface ReadingPage {
  data: AyahContent[];
  nextCursor: number | null;
  prevCursor: number | null;
  hasNext: boolean;
  hasPrevious: boolean;
  anchorUuid?: number;
}

export interface BookSourceMetadata {
  provider: 'quran-foundation';
  resourceGroup: 'quran_core' | 'translations' | 'tafsirs';
  resourceId: number;
  language: string;
  direction: 'ltr' | 'rtl';
}

export type BookDescriptionOrigin = 'editorial' | 'provider';

export type BookReadingStatus = 'ready' | 'unavailable' | 'unsupported';

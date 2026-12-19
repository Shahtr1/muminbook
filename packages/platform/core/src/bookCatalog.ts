export interface BookSourceMetadata {
  provider: 'quran-foundation';
  resourceGroup: 'quran_core' | 'translations' | 'tafsirs';
  resourceId: number;
  language: string;
  direction: 'ltr' | 'rtl';
}

export type BookDescriptionOrigin = 'editorial' | 'provider';

export type BookReadingStatus = 'ready' | 'unavailable' | 'unsupported';

export const IBN_KATHIR_SOURCE = 'ibn-kathir';
export const IBN_KATHIR_RESOURCE_ID = 169;

export interface TafsirCoverage {
  passageId?: number;
  endUuid: number;
  from: string;
  to: string;
}

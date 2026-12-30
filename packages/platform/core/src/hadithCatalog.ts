export const hadithCollections = {
  'sahih-bukhari': {
    title: 'Sahih al-Bukhari',
    arabicTitle: 'صحيح البخاري',
    compiler: 'Muhammad ibn Ismail al-Bukhari',
    cover: 'sahih-bukhari-cover.jpg',
    color: '#18271b',
  },
  'sahih-muslim': {
    title: 'Sahih Muslim',
    arabicTitle: 'صحيح مسلم',
    compiler: 'Muslim ibn al-Hajjaj',
    cover: 'sahih-muslim-cover.jpg',
    color: '#093826',
  },
  'sunan-abi-dawud': {
    title: 'Sunan Abi Dawud',
    arabicTitle: 'سنن أبي داود',
    compiler: 'Abu Dawud al-Sijistani',
    cover: 'sunan-abi-dawud-cover.jpg',
    color: '#182636',
  },
  'jami-al-tirmidhi': {
    title: 'Jamiʿ al-Tirmidhi',
    arabicTitle: 'جامع الترمذي',
    compiler: 'Muhammad ibn Isa al-Tirmidhi',
    cover: 'jami-al-tirmidhi-cover.jpg',
    color: '#ab521e',
  },
  'sunan-al-nasai': {
    title: 'Sunan al-Nasa’i',
    arabicTitle: 'سنن النسائي',
    compiler: 'Ahmad ibn Shuayb al-Nasa’i',
    cover: 'sunan-al-nasai-cover.jpg',
    color: '#0f4a50',
  },
  'sunan-ibn-majah': {
    title: 'Sunan Ibn Majah',
    arabicTitle: 'سنن ابن ماجه',
    compiler: 'Muhammad ibn Yazid Ibn Majah',
    cover: 'sunan-ibn-majah-cover.jpg',
    color: '#46243e',
  },
} as const;

export type HadithCollection = keyof typeof hadithCollections;
export const hadithCollectionIds = Object.keys(
  hadithCollections
) as HadithCollection[];

export function isHadithCollection(
  source: unknown
): source is HadithCollection {
  return typeof source === 'string' && Object.hasOwn(hadithCollections, source);
}

export const hadithGrades = {
  sahih: { en: 'Sahih', ar: 'صحيح' },
  hasan: { en: 'Hasan', ar: 'حسن' },
  daif: { en: 'Da‘if', ar: 'ضعيف' },
  other: { en: 'Other grades', ar: 'أحكام أخرى' },
} as const;

export type HadithGrade = keyof typeof hadithGrades;
export const hadithSortOrders = [
  'number',
  'number-desc',
  'grade',
  'weakest',
] as const;
export type HadithSortOrder = (typeof hadithSortOrders)[number];
export type HadithLanguage = 'en' | 'ar';
export const hadithSections = [
  'explanation',
  'benefits',
  'references',
] as const;
export type HadithSection = (typeof hadithSections)[number];

export function hadithEditionLanguage(
  edition: string
): HadithLanguage | undefined {
  if (edition.startsWith('hadeethenc:ar:')) return 'ar';
  if (edition.startsWith('hadeethenc:en:')) return 'en';
  return undefined;
}

export interface HadithText {
  title: string;
  text: string;
  grade: string;
  attribution: string;
  explanation: string;
  lessons: string[];
}

export interface HadithTopic {
  id: number;
  parentId: number | null;
  ar: string;
  en?: string;
}

export interface HadithEntry {
  id: number;
  ar: HadithText;
  en?: HadithText;
  englishStatus: 'available' | 'pending' | 'unavailable';
  grade: HadithGrade;
  topics: number[];
  reference: string;
  collections: { source: HadithCollection; number?: string }[];
  editions: { ar: string; en?: string };
  sourceEntries?: { id: number; label?: string }[];
}

export const hadithEnglishStatus = {
  pending: 'English is pending for this Arabic revision.',
  unavailable: 'An English translation is unavailable.',
} as const;

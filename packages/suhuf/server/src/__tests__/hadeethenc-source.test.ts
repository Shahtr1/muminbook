import { describe, expect, it } from 'vitest';
import {
  hadithCollectionsFromAttribution,
  joinHadithRow,
  normalizeHadithSearch,
} from '../services/hadeethenc-source.service.js';

const ar = {
  id: 65065,
  title: 'مثال',
  hadeeth: 'نص عربي',
  grade: 'ضعيف',
  attribution: 'رواه أبو داود والترمذي',
  reference: 'أبو داود (1/44) (51)\nالترمذي (2/81) (102)',
  explanation: 'شرح',
  hints: '["فائدة"]',
  version: 2,
};
const en = {
  id: ar.id,
  title: 'Example',
  hadeeth: 'English text',
  grade: 'Weak hadith',
  attribution: 'Narrated by Abu Dawud and al-Tirmidhi',
  explanation: null,
  hints: null,
  ar_version: 2,
};

describe('HadeethEnc snapshot records', () => {
  it('preserves source text and both named collections when the editions match', () => {
    const record = joinHadithRow(ar, en, [12, 85]);
    expect(record).toMatchObject({
      grade: 'daif',
      topics: [12, 85],
      englishStatus: 'available',
      ar: { text: ar.hadeeth, grade: ar.grade, lessons: ['فائدة'] },
      en: { text: en.hadeeth, grade: en.grade },
      collections: [
        { source: 'sunan-abi-dawud', number: '51' },
        { source: 'jami-al-tirmidhi', number: '102' },
      ],
    });
    expect(record.editions.en).toMatch(/^hadeethenc:en:2:/);
  });

  it('withholds English from an earlier Arabic revision and keeps the current Arabic grade', () => {
    const record = joinHadithRow(
      ar,
      { ...en, ar_version: 1, grade: 'Authentic hadith' },
      []
    );
    expect(record.grade).toBe('daif');
    expect(record.englishStatus).toBe('pending');
    expect(record.en).toBeUndefined();
    expect(record.editions.en).toBeUndefined();
  });

  it('uses explicit attribution and accepts both collections for an agreed-upon hadith', () => {
    expect(hadithCollectionsFromAttribution('مُتَّفَقٌ عَلَيْهِ', '')).toEqual([
      { source: 'sahih-bukhari' },
      { source: 'sahih-muslim' },
    ]);
    expect(hadithCollectionsFromAttribution('رواه أحمد', 'البخاري')).toEqual(
      []
    );
    expect(normalizeHadithSearch(' أَبُو داود ')).toBe('ابو داود');
  });
});

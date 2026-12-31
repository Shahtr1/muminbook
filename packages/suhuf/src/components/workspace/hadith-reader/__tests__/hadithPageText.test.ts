import type { HadithEntry } from '@muminbook/core';
import { expect, it } from 'vitest';
import { hadithPageText } from '../hadithPageText';

const arabic: HadithEntry['ar'] = {
  title: 'عنوان الحديث',
  text: 'نص الحديث',
  grade: 'صحيح',
  attribution: 'رواه البخاري',
  explanation: 'شرح الحديث',
  lessons: ['فوائد الحديث'],
};
const entry: HadithEntry = {
  id: 1,
  ar: arabic,
  englishStatus: 'unavailable',
  grade: 'sahih',
  topics: [],
  reference: '',
  collections: [{ source: 'sahih-bukhari', number: '1' }],
  editions: { ar: 'fixture-ar' },
};

it('keeps the Arabic source intact and has no English view without a translation', () => {
  expect(hadithPageText(entry, 'ar')).toBe(arabic);
  expect(hadithPageText(entry, 'en')).toBeUndefined();
});

it('preserves complete English wording and suppresses fields that would mix languages', () => {
  const translation: HadithEntry['ar'] = {
    title: 'A translated title',
    text: '  A translated narration.  ',
    grade: 'Authentic',
    attribution: 'Recorded by al-Bukhari.',
    explanation: 'The provided explanation.',
    lessons: ['A translated benefit.'],
  };
  expect(hadithPageText({ ...entry, en: translation }, 'en')).toEqual(
    translation
  );
  expect(
    hadithPageText(
      {
        ...entry,
        en: {
          ...translation,
          title: ' ',
          grade: arabic.grade,
          attribution: '',
          explanation: `An incomplete translation with ${arabic.explanation}`,
          lessons: [...translation.lessons, ...arabic.lessons],
        },
      },
      'en'
    )
  ).toEqual({
    title: 'Hadith title unavailable in English',
    text: translation.text,
    grade: '',
    attribution: 'Attribution unavailable in English.',
    explanation: '',
    lessons: [],
  });
});

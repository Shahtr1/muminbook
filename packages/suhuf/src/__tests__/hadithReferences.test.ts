import { expect, it } from 'vitest';
import { englishHadithReferences } from '../hadithReferences';

it('labels recognized titles and preserves the supplied volume, page, and number', () => {
  expect(
    englishHadithReferences(
      [
        'صحيح البخاري (1/12) (18).',
        'صحيح مسلم (3/1333) (1709).',
        'إرشاد الساري لشرح صحيح البخاري (1/99).',
        'عمدة القاري شرح صحيح البخاري (24/277).',
        'سنن أبي داود (١/٤٤) (٥١).',
      ].join('\n')
    )
  ).toEqual([
    'Sahih al-Bukhari · Vol. 1, p. 12, hadith 18',
    'Sahih Muslim · Vol. 3, p. 1333, hadith 1709',
    'Irshad al-Sari (commentary on Sahih al-Bukhari) · Vol. 1, p. 99',
    'Umdat al-Qari (commentary on Sahih al-Bukhari) · Vol. 24, p. 277',
    'Sunan Abi Dawud · Vol. 1, p. 44, hadith 51',
  ]);
});

it('leaves unrecognized titles and ambiguous locators to the original Arabic', () => {
  expect(englishHadithReferences('شرح آخر (1/3).\nصحيح البخاري (18).')).toEqual(
    []
  );
});

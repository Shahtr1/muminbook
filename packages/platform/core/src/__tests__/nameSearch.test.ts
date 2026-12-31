import { expect, it } from 'vitest';
import { createNameSearch, normalizeSearchText } from '../nameSearch.js';
import {
  getReciterSearchAliases,
  getSurahSearchAliases,
} from '../reading/quranSearch.js';

it.each(['Anaam', "An'aam", 'Al Anaam', 'Al-An‘ām', 'الأنعام'])(
  'finds the displayed surah name using %s',
  (query) => {
    expect(
      createNameSearch(query).matches(
        'Al-An’aam',
        'سُورَةُ ٱلْأَنْعَامِ',
        ...getSurahSearchAliases(6)
      )
    ).toBe(true);
  }
);

it('matches numerals and Arabic marks without changing other scripts', () => {
  expect(normalizeSearchText('جُـزْء ٣۰')).toBe('جزء 30');
  expect(normalizeSearchText('हिन्दी')).toBe('हिन्दी');
  expect(createNameSearch('۳').matches(3)).toBe(true);
  expect(createNameSearch('٣').matches(30)).toBe(false);
  expect(createNameSearch('[2026]').matches('Notes [٢٠٢٦]')).toBe(true);
  expect(createNameSearch('[2026]').matches('Notes 2026')).toBe(false);
});

it('ranks exact names first and matches separate words across fields', () => {
  expect(
    createNameSearch('anaam').filter(
      ['Al-An’aam', 'Anaam', 'Al-Falaq'],
      (name) => [name]
    )
  ).toEqual(['Anaam', 'Al-An’aam']);
  expect(createNameSearch('juz ٣٠').matches('Juz', 30)).toBe(true);
  expect(createNameSearch('juz ٣').matches('Juz', 30)).toBe(false);
  expect(createNameSearch('').matches(undefined)).toBe(true);
  expect(createNameSearch('').filter(['Al-An’aam'], (name) => [name])).toEqual([
    'Al-An’aam',
  ]);
});

it('searches common reciter spellings and Arabic aliases', () => {
  const name = 'Mishari Rashid Al-Afasi';
  const fields = [name, ...getReciterSearchAliases(name)];
  expect(createNameSearch('مشاري العفاسي').matches(...fields)).toBe(true);
  expect(createNameSearch('Alafasy').matches(...fields)).toBe(true);
  expect(getReciterSearchAliases('Other reciter')).toEqual([]);
});

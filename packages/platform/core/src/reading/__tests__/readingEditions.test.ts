import { expect, it } from 'vitest';
import {
  hadithCollectionIds,
  hadithEditionLanguage,
  isHadithCollection,
} from '../hadithCatalog.js';
import { supportedQuranRecitationStyle } from '../quranRecitations.js';

it('recognizes registered Hadith editions and retains the edition language', () => {
  expect(hadithCollectionIds.every(isHadithCollection)).toBe(true);
  expect(isHadithCollection('indopak')).toBe(false);
  expect(isHadithCollection(null)).toBe(false);
  expect(hadithEditionLanguage('hadeethenc:ar:123')).toBe('ar');
  expect(hadithEditionLanguage('hadeethenc:en:123')).toBe('en');
  expect(hadithEditionLanguage('indopak:123')).toBeUndefined();
});

it('accepts supported recitation styles and excludes the unsupported recording sets', () => {
  expect(supportedQuranRecitationStyle(' Murattal ', '7')).toBe('Murattal');
  expect(supportedQuranRecitationStyle('Mujawwad')).toBe('Mujawwad');
  expect(supportedQuranRecitationStyle('mujawwid')).toBe('Mujawwad');
  expect(supportedQuranRecitationStyle('Unknown')).toBeUndefined();
  expect(supportedQuranRecitationStyle(null)).toBeUndefined();
  expect(supportedQuranRecitationStyle(undefined)).toBeUndefined();
  for (const recordingSet of ['12', '168', '173'])
    expect(
      supportedQuranRecitationStyle('Murattal', recordingSet)
    ).toBeUndefined();
});

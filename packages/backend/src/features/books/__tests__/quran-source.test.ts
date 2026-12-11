import {
  QURAN_AYAH_COUNT,
  QURAN_TAWBAH_FIRST_AYAH,
  QuranDivisionType,
} from '@muminbook/core';
import { expect, it } from 'vitest';
import { loadJSONFiles } from '../../../utils/loadJSONFiles.js';
import {
  getBundledQuranStructure,
  getQuranDivisionStart,
} from '../services/quran-source.js';
import { surahsApi } from '../seed/surahsApi.js';

it.each(['quran', 'sahih-international'])(
  'has exactly one nonblank entry per ayah in the bundled %s edition',
  (folder) => {
    const verses = loadJSONFiles(`json/${folder}`).sort(
      (a, b) => a.uuid - b.uuid
    );
    expect(verses).toHaveLength(QURAN_AYAH_COUNT);
    expect(
      verses
        .filter(
          ({ uuid, ayah }, index) =>
            uuid !== index + 1 || typeof ayah !== 'string' || !ayah.trim()
        )
        .map(({ uuid }) => uuid)
    ).toEqual([]);
  }
);

it('preserves every surah boundary and the At-Tawbah opening', () => {
  const ayahs = getBundledQuranStructure();
  expect(surahsApi).toHaveLength(114);
  let offset = 0;
  for (const { uuid, totalAyat } of surahsApi) {
    expect(getQuranDivisionStart(QuranDivisionType.Surah, uuid)).toBe(
      offset + 1
    );
    expect(
      ayahs
        .slice(offset, offset + totalAyat)
        .every(
          (ayah, index) =>
            ayah.surahId === uuid &&
            ayah.sno === index + 1 &&
            ayah.surahStart === (index === 0)
        )
    ).toBe(true);
    offset += totalAyat;
  }
  expect(offset).toBe(QURAN_AYAH_COUNT);
  expect(getQuranDivisionStart(QuranDivisionType.Surah, 9)).toBe(
    QURAN_TAWBAH_FIRST_AYAH
  );
});

import {
  QURAN_AYAH_COUNT,
  QURAN_DIVISION_COUNTS,
  QURAN_TAWBAH_FIRST_AYAH,
  QuranDivisionType,
} from '@muminbook/core';
import { expect, it } from 'vitest';
import { loadJSONFiles } from '../../../utils/loadJSONFiles.js';
import {
  getBundledQuranStructure,
  getQuranDivisionStart,
  getQuranPassage,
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

it.each(Object.values(QuranDivisionType))(
  'maps every %s division to a contiguous ordered ayah range',
  (type) => {
    let latest = 0;
    for (let uuid = 1; uuid <= QURAN_AYAH_COUNT; uuid++) {
      const passage = getQuranPassage(uuid);
      const number = passage.divisions[type];
      if (number === latest) {
        expect(passage.starts).not.toContain(type);
      } else {
        expect(number).toBe(latest + 1);
        expect(passage.starts).toContain(type);
        expect(getQuranDivisionStart(type, number, true)).toBe(uuid);
        latest = number;
      }
    }
    expect(latest).toBe(QURAN_DIVISION_COUNTS[type]);
  }
);

it('reports simultaneous division starts at the same ayah', () => {
  expect(getQuranPassage(149)).toEqual({
    uuid: 149,
    ayahNumber: 142,
    divisions: { surah: 2, juz: 2, manzil: 1, ruku: 18, hizb: 3 },
    starts: [
      QuranDivisionType.Juz,
      QuranDivisionType.Ruku,
      QuranDivisionType.Hizb,
    ],
  });
});

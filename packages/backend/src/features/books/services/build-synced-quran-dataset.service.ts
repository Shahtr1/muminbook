import {
  QURAN_AYAH_COUNT,
  QURAN_DIVISION_COUNTS,
  QuranDivisionType,
} from '@muminbook/core';
import { z } from 'zod';
import type {
  SyncedQuranAyah,
  SyncedQuranWord,
} from '../models/quran-sync.model.js';
const positiveInt = z.number().int().positive();
const chapterSchema = z.object({
  id: positiveInt.max(114),
  verses_count: positiveInt,
});
const verseSchema = z.object({
  id: positiveInt.max(QURAN_AYAH_COUNT),
  verse_key: z.string(),
  chapter_id: positiveInt.max(114),
  verse_number: positiveInt,
  juz_number: positiveInt.max(30),
  manzil_number: positiveInt.max(7),
  ruku_number: positiveInt.max(QURAN_DIVISION_COUNTS[QuranDivisionType.Ruku]),
  rub_el_hizb_number: positiveInt.max(240),
  sajdah_number: positiveInt.nullable(),
  words_count: positiveInt,
});
const wordSchema = z.object({
  verse_id: positiveInt.max(QURAN_AYAH_COUNT),
  position: positiveInt,
  char_type_name: z.enum(['word', 'end']),
  text_indopak_nastaleeq: z.string().refine((text) => text.trim().length > 0),
});
type SyncRecord = { record_type?: string; [key: string]: unknown };

export function buildSyncedQuranDataset(coreRecords: SyncRecord[]) {
  const chapters = new Map<number, number>();
  const wordsByVerse = new Map<number, SyncedQuranWord[]>();
  const verses: z.infer<typeof verseSchema>[] = [];

  for (const record of coreRecords) {
    if (record.record_type === 'chapter') {
      const { id, verses_count } = chapterSchema.parse(record);
      if (chapters.has(id)) throw new Error(`Duplicate Quran chapter ${id}.`);
      chapters.set(id, verses_count);
    }
    if (record.record_type === 'verse') verses.push(verseSchema.parse(record));
    if (record.record_type === 'word') {
      const word = wordSchema.parse(record);
      const words = wordsByVerse.get(word.verse_id) ?? [];
      words.push({
        position: word.position,
        text: word.text_indopak_nastaleeq,
        char_type_name: word.char_type_name,
      });
      wordsByVerse.set(word.verse_id, words);
    }
  }
  if (chapters.size !== 114 || verses.length !== QURAN_AYAH_COUNT) {
    throw new Error('Quran Foundation returned an incomplete Quran.');
  }
  verses.sort((first, second) => first.id - second.id);

  let chapterId = 1;
  let verseNumber = 1;
  let lastRuku = 0;
  const ayat = verses.map((verse, index): SyncedQuranAyah => {
    if (
      verse.id !== index + 1 ||
      verse.chapter_id !== chapterId ||
      verse.verse_number !== verseNumber ||
      verse.verse_key !== `${chapterId}:${verseNumber}`
    )
      throw new Error(
        `Unexpected Quran ayah ${verse.verse_key} at ID ${index + 1}.`
      );
    if (verse.ruku_number !== lastRuku && verse.ruku_number !== lastRuku + 1)
      throw new Error(`Unexpected ruku boundary at ${verse.verse_key}.`);
    lastRuku = verse.ruku_number;
    if (verseNumber === chapters.get(chapterId)) {
      chapterId++;
      verseNumber = 1;
    } else {
      verseNumber++;
    }

    const words = wordsByVerse
      .get(verse.id)
      ?.sort((first, second) => first.position - second.position);
    if (
      !words ||
      words.length !== verse.words_count + 1 ||
      words.some(
        (word, i) =>
          word.position !== i + 1 ||
          word.char_type_name !== (i === words.length - 1 ? 'end' : 'word')
      )
    )
      throw new Error(
        `Incomplete IndoPak word sequence at ${verse.verse_key}.`
      );

    return {
      uuid: verse.id,
      sno: verse.verse_number,
      surahId: verse.chapter_id,
      juzId: verse.juz_number,
      manzil: verse.manzil_number,
      ruku: verse.ruku_number,
      hizbQuarter: verse.rub_el_hizb_number,
      surahStart: verse.verse_number === 1,
      sajda: verse.sajdah_number,
      // The sync resource supplies the edition as ordered words. Keep every
      // character from those records, including the final ayah marker.
      ayah: words.map(({ text }) => text).join(' '),
      words,
    };
  });
  if (chapterId !== 115)
    throw new Error('Quran Foundation did not supply every complete surah.');
  if (lastRuku !== QURAN_DIVISION_COUNTS[QuranDivisionType.Ruku])
    throw new Error(
      `Quran Foundation did not supply all ${QURAN_DIVISION_COUNTS[QuranDivisionType.Ruku]} rukus.`
    );
  return { ayat };
}

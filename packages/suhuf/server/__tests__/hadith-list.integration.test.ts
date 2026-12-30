import { randomUUID } from 'node:crypto';
import type { HadithGrade, HadithSortOrder } from '@muminbook/core';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  HADITH_LIBRARY_ID,
  HadithLibraryStateModel,
  HadithRecordModel,
} from '../models/hadith-library.model.js';
import { getHadith, listHadiths } from '../services/hadith-library.service.js';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
const source = 'sunan-abi-dawud';
const generation = 'hadith-list-fixture';

describe.skipIf(!mongoUri)('hadith sidebar pagination', () => {
  let seeded = false;
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_hadith_test_${randomUUID().replaceAll('-', '')}`,
    });
    await HadithLibraryStateModel.create({
      _id: HADITH_LIBRARY_ID,
      generation,
      collections: [source],
      downloads: {},
      topics: [],
    });
    seeded = true;
    const fixtures: [number, string | undefined, HadithGrade][] = [
      [35, '2', 'hasan'],
      [19, '2a', 'daif'],
      [12, '10', 'sahih'],
      [8, undefined, 'other'],
      [20, undefined, 'hasan'],
    ];
    await HadithRecordModel.insertMany(
      fixtures.map(([id, number, grade]) => ({
        generation,
        id,
        grade,
        collections: [{ source, number }],
        englishStatus: 'unavailable',
        ar: { title: `Hadith ${id}`, text: 'Fixture text' },
        editions: { ar: 'hadeethenc:ar:1:fixture' },
        searchText: `hadith ${id}`,
      }))
    );
  });

  afterAll(async () => {
    try {
      if (seeded) await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });

  async function readAll(order: HadithSortOrder, grade?: HadithGrade) {
    let after: number | undefined;
    let afterRef: string | undefined;
    let afterGrade: HadithGrade | undefined;
    const ids: number[] = [];
    do {
      const page = await listHadiths(source, {
        order,
        grade,
        after,
        afterRef,
        afterGrade,
        limit: 2,
      });
      ids.push(...page.items.map(({ id }) => id));
      after = page.next ?? undefined;
      afterRef =
        ('nextReference' in page ? page.nextReference : undefined) ?? undefined;
      afterGrade =
        ('nextGrade' in page ? page.nextGrade : undefined) ?? undefined;
      expect(ids.length).toBeLessThanOrEqual(5);
    } while (after !== undefined);
    return ids;
  }

  it('sorts source numbers and suffixes across pages, with unnumbered records last', async () => {
    expect(await readAll('number')).toEqual([35, 19, 12, 8, 20]);
    expect(await readAll('number-desc')).toEqual([12, 19, 35, 8, 20]);
  });

  it('preserves the grade filter while sorting and paginates both grade orders', async () => {
    expect(await readAll('number', 'hasan')).toEqual([35, 20]);
    expect(await readAll('grade')).toEqual([12, 20, 35, 19, 8]);
    expect(await readAll('weakest')).toEqual([19, 20, 35, 12, 8]);
  });

  it('links matching source entries across pages and keeps different titles separate', async () => {
    const copies = await getHadith(source, 35);
    if (!copies) throw new Error('Missing hadith fixture');
    const base = {
      ...copies,
      generation,
      searchText: 'fixture',
      englishStatus: 'unavailable',
    };
    await HadithRecordModel.insertMany([
      { ...base, id: 90 },
      { ...base, id: 91, ar: { ...base.ar, title: 'A different title' } },
    ]);
    const page = await listHadiths(source, {
      order: 'number',
      includeSourceEntries: true,
      limit: 1,
    });
    expect(page.items[0]).toMatchObject({
      id: 35,
      sourceEntries: [{ id: 35 }, { id: 90 }],
    });
    expect(await getHadith(source, 90, true)).toMatchObject({
      id: 90,
      sourceEntries: [{ id: 35 }, { id: 90 }],
    });
    expect((await getHadith(source, 91, true))?.sourceEntries).toBeUndefined();
  });
});

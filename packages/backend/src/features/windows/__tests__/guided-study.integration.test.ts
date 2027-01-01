import mongoose, { Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isHadithCollection } from '@muminbook/core';
import {
  deleteSuhuf,
  ensureGuidedStudy,
  listOwnedSuhufAnnotations,
  listOwnedSuhufData,
} from '@muminbook/suhuf-server';
import {
  createRootFolder,
  provisionStudyResources,
  findDocumentBacklinks,
  listOwnedExplorerData,
} from '@muminbook/explorer-server';
import { booksCatalog } from '../../books/seed/booksCatalog.js';

async function collectRows(rows: AsyncIterable<unknown>) {
  const result: unknown[] = [];
  for await (const row of rows) result.push(row);
  return result;
}

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
describe.skipIf(!mongoUri)('Guided Study across Suhuf and Explorer', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_guided_workflow_${randomUUID().replace(/-/g, '')}`,
    });
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it('saves the actual template through document validation and indexes multiple citing files', async () => {
    const owner = new Types.ObjectId();
    await createRootFolder(owner);
    const windows = new Set<string>();
    let workspaceId: Types.ObjectId | undefined;
    const address = (source: string, uuid: number) => ({
      source,
      edition: 'fixture-edition',
      kind: isHadithCollection(source)
        ? 'hadith'
        : source === 'ibn-kathir'
          ? 'commentary'
          : 'ayah',
      passage: String(uuid),
    });
    const services: Parameters<typeof ensureGuidedStudy>[1] = {
      resolvePassage: async (source: string, uuid: number) => ({
        uuid,
        title: source,
        citation: {
          address: address(source, uuid),
          label: `${source} · ${uuid}`,
        },
        quotationText: `Fixture text for ${source} ${uuid}`,
      }),
      provisionFiles: (user, folder, name, files) =>
        provisionStudyResources(user, folder, name, files, async () => true),
      hasCapacity: async () => true,
      hasWindow: async (window: Types.ObjectId) => windows.has(String(window)),
      openWindow: async (workspace: Types.ObjectId, window: Types.ObjectId) => {
        windows.add(String(window));
        workspaceId = workspace;
        return true;
      },
    };
    await ensureGuidedStudy(owner, services);
    await ensureGuidedStudy(owner, services);
    expect(windows.size).toBe(1);
    const resources = await collectRows(listOwnedExplorerData(owner));
    expect(resources).toHaveLength(9);
    const workspaces = await collectRows(listOwnedSuhufData(owner));
    expect(workspaces).toEqual([
      expect.objectContaining({
        title: 'The Nearness of Allah — A Study of Ibn Kathir',
      }),
    ]);
    const passages = new Map<string, number>([
      ['indopak', 193],
      ['sahih', 193],
      ['ibn-kathir', 193],
      ['sahih-bukhari', 3232],
      ['sahih-muslim', 3232],
      ['sunan-abi-dawud', 5496],
      ['jami-al-tirmidhi', 5496],
      ['sunan-al-nasai', 5479],
      ['sunan-ibn-majah', 5496],
    ]);
    expect(new Set(passages.keys())).toEqual(
      new Set(booksCatalog.map(({ uuid }) => uuid))
    );
    for (const [source, uuid] of passages) {
      expect(
        await findDocumentBacklinks(owner, address(source, uuid))
      ).not.toEqual([]);
    }
    const matches = await findDocumentBacklinks(owner, address('sahih', 193));
    expect(new Set(matches.map(({ id }) => id)).size).toBeGreaterThanOrEqual(4);
    expect(
      matches.filter(({ name }) => name === 'Supplication in the Sunnah')
    ).toHaveLength(2);
    expect(
      await findDocumentBacklinks(new Types.ObjectId(), address('sahih', 193))
    ).toEqual([]);
    expect(workspaceId).toBeDefined();
    await deleteSuhuf(workspaceId!, owner);
    expect(await collectRows(listOwnedSuhufData(owner))).toEqual([]);
    expect(await collectRows(listOwnedSuhufAnnotations(owner))).toEqual([]);
    expect(await collectRows(listOwnedExplorerData(owner))).toEqual(resources);
    expect(await findDocumentBacklinks(owner, address('sahih', 193))).toEqual(
      matches
    );
  });
});

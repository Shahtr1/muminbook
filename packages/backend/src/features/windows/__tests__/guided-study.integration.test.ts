import mongoose, { Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isHadithCollection } from '@muminbook/core';
import { ensureGuidedStudy, listOwnedSuhufData } from '@muminbook/suhuf-server';
import {
  createRootFolder,
  provisionStudyResources,
  findDocumentBacklinks,
  listOwnedExplorerData,
} from '@muminbook/explorer-server';
import { booksCatalog } from '../../books/seed/booksCatalog.js';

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
      openWindow: async (
        _workspace: Types.ObjectId,
        window: Types.ObjectId
      ) => {
        windows.add(String(window));
        return true;
      },
    };
    await ensureGuidedStudy(owner, services);
    await ensureGuidedStudy(owner, services);
    expect(windows.size).toBe(1);
    const resources: unknown[] = [];
    for await (const resource of listOwnedExplorerData(owner))
      resources.push(resource);
    expect(resources).toHaveLength(9);
    const workspaces: unknown[] = [];
    for await (const workspace of listOwnedSuhufData(owner))
      workspaces.push(workspace);
    expect(workspaces).toEqual([
      expect.objectContaining({ title: 'Calling Upon Allah' }),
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
  });
});

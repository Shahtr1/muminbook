import mongoose, { Types } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ensureExampleStudy,
  listOwnedSuhufData,
} from '@muminbook/suhuf-server';
import {
  createRootFolder,
  provisionStudyResources,
  findDocumentBacklinks,
  listOwnedExplorerData,
} from '@muminbook/explorer-server';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
describe.skipIf(!mongoUri)('Example Study across Suhuf and Explorer', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_example_workflow_${randomUUID().replace(/-/g, '')}`,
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
      kind: source === 'ibn-kathir' ? 'commentary' : 'ayah',
      passage: String(uuid),
    });
    const services: Parameters<typeof ensureExampleStudy>[1] = {
      resolvePassage: async (source: string, uuid: number) => ({
        uuid,
        title: source,
        citation: {
          address: address(source, uuid),
          label: `${source} · 1:${uuid}`,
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
    await ensureExampleStudy(owner, services);
    await ensureExampleStudy(owner, services);
    expect(windows.size).toBe(1);
    const resources: unknown[] = [];
    for await (const resource of listOwnedExplorerData(owner))
      resources.push(resource);
    expect(resources).toHaveLength(8);
    const workspaces: unknown[] = [];
    for await (const workspace of listOwnedSuhufData(owner))
      workspaces.push(workspace);
    expect(workspaces).toHaveLength(1);
    const matches = await findDocumentBacklinks(owner, address('sahih', 5));
    expect(new Set(matches.map(({ id }) => id)).size).toBeGreaterThanOrEqual(4);
    expect(
      await findDocumentBacklinks(new Types.ObjectId(), address('sahih', 5))
    ).toEqual([]);
  });
});

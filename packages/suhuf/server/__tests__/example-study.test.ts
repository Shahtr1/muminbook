import { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import {
  configureProductLimits,
  documentCitations,
  documentLocationMatches,
  isDocumentAddress,
} from '@muminbook/core';
import {
  buildExampleConfig,
  buildExampleDocuments,
  studyFileNames,
  type StudyPassage,
} from '../seed/example-study.js';
import {
  ensureExampleStudy,
  type ExampleStudyServices,
} from '../services/example-study.service.js';
import { ExampleStudyModel } from '../models/example-study.model.js';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import SuhufModel from '../models/suhuf.model.js';
import { deleteSuhuf } from '../services/workspace.service.js';
import { deleteOwnedSuhufData } from '../services/account-workspaces.service.js';

function passage(source: string, uuid: number): StudyPassage {
  return {
    citation: {
      address: {
        source,
        edition: 'test-edition',
        kind: source === 'ibn-kathir' ? 'commentary' : 'ayah',
        passage: String(uuid),
      },
      label: `${source} · 1:${uuid}`,
    },
    quotationText: `Fixture wording for ${source} ${uuid}`,
    uuid,
    title: source,
  };
}
const sources = {
  arabic: passage('indopak', 5),
  worship: passage('sahih', 5),
  guidance: passage('sahih', 6),
  path: passage('sahih', 7),
  commentary: passage('ibn-kathir', 5),
  guidanceCommentary: passage('ibn-kathir', 6),
};

it('builds complete, repeatable study documents with exact quotations and valid reciprocal destinations', () => {
  const ids = studyFileNames.map(() => String(new Types.ObjectId()));
  const documents = buildExampleDocuments(ids, sources);
  expect(documents).toEqual(buildExampleDocuments(ids, sources));
  const references = documents.flatMap(({ draft }) =>
    documentCitations(draft.content)
  );
  expect(
    references.some(({ text }) => text === sources.worship.quotationText)
  ).toBe(true);
  for (const {
    citation: { address },
  } of references) {
    if (!isDocumentAddress(address)) continue;
    const destination = documents[ids.indexOf(address.fileId)];
    expect(destination).toBeDefined();
    if (address.location)
      expect(
        documentLocationMatches(destination.draft.content, address.location)
      ).toBe(true);
  }
  expect(documents).toHaveLength(6);
  expect(
    buildExampleConfig(String(new Types.ObjectId()), ids, sources).layout
      ?.connectionTabs
  ).toHaveLength(3);
  try {
    configureProductLimits({ maxSuhufFileTabs: 1 });
    const config = buildExampleConfig(
      String(new Types.ObjectId()),
      ids,
      sources
    );
    expect(config.panels.flatMap((panel) => panel.tabs ?? [])).toHaveLength(1);
    expect(config.layout?.isSplit).toBe(false);
  } finally {
    configureProductLimits();
  }
});

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
describe.skipIf(!mongoUri)('private Example Study provisioning', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_example_study_${randomUUID().replace(/-/g, '')}`,
    });
    await Promise.all([
      ExampleStudyModel.init(),
      SuhufModel.init(),
      SuhufAnnotationModel.init(),
    ]);
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  function services() {
    const windows = new Set<string>();
    const result = {
      resolvePassage: vi.fn(async (source: string, uuid: number) =>
        passage(source, uuid)
      ),
      provisionFiles: vi
        .fn<ExampleStudyServices['provisionFiles']>()
        .mockResolvedValue(undefined),
      openWindow: vi.fn(
        async (_workspace: Types.ObjectId, window: Types.ObjectId) => {
          windows.add(String(window));
          return true;
        }
      ),
      hasWindow: vi.fn(async (window: Types.ObjectId) =>
        windows.has(String(window))
      ),
      hasCapacity: vi.fn(async () => true),
    };
    return result;
  }
  it('retries partial provisioning with the same IDs, preserves edits, and never recreates a deleted example', async () => {
    const owner = new Types.ObjectId();
    const other = new Types.ObjectId();
    const host = services();
    host.provisionFiles.mockRejectedValueOnce(new Error('interrupted'));
    await expect(ensureExampleStudy(owner, host)).rejects.toThrow(
      'interrupted'
    );
    const marker = await ExampleStudyModel.findById(owner).lean();
    expect(marker?.completedAt).toBeUndefined();
    await ensureExampleStudy(owner, host);
    expect(host.provisionFiles.mock.calls[0]).toEqual(
      host.provisionFiles.mock.calls[1]
    );
    expect(await SuhufModel.countDocuments({ userId: owner })).toBe(1);
    expect(await SuhufAnnotationModel.countDocuments({ owner })).toBe(4);
    await SuhufModel.updateOne(
      { _id: marker!.workspaceId },
      { title: 'My own notes' }
    );
    await ensureExampleStudy(owner, host);
    expect((await SuhufModel.findById(marker!.workspaceId))?.title).toBe(
      'My own notes'
    );
    await ensureExampleStudy(other, host);
    expect((await ExampleStudyModel.findById(other))?.fileIds).not.toEqual(
      marker?.fileIds
    );
    await deleteSuhuf(marker!.workspaceId, owner);
    await ensureExampleStudy(owner, host);
    expect(await SuhufModel.countDocuments({ userId: owner })).toBe(0);
    await deleteOwnedSuhufData(owner);
    expect(await ExampleStudyModel.findById(owner)).toBeNull();
    expect(await SuhufAnnotationModel.countDocuments({ owner })).toBe(0);
    expect(await SuhufModel.countDocuments({ userId: other })).toBe(1);
  });
  it('defers provisioning if the window limit is reached or the required edition is unavailable', async () => {
    const owner = new Types.ObjectId();
    const host = services();
    host.hasCapacity.mockResolvedValueOnce(false);
    await ensureExampleStudy(owner, host);
    expect(host.resolvePassage).not.toHaveBeenCalled();
    host.resolvePassage.mockResolvedValueOnce(
      undefined as unknown as StudyPassage
    );
    await ensureExampleStudy(owner, host);
    expect(await ExampleStudyModel.findById(owner)).toBeNull();
    expect(host.provisionFiles).not.toHaveBeenCalled();
  });

  it('claims one provisioning operation during concurrent first opens', async () => {
    const owner = new Types.ObjectId();
    const host = services();
    await Promise.all([
      ensureExampleStudy(owner, host),
      ensureExampleStudy(owner, host),
    ]);
    expect(host.provisionFiles).toHaveBeenCalledOnce();
    expect(host.openWindow).toHaveBeenCalledOnce();
    expect(await SuhufModel.countDocuments({ userId: owner })).toBe(1);
    expect(await SuhufAnnotationModel.countDocuments({ owner })).toBe(4);
    expect(
      (await ExampleStudyModel.findById(owner))?.provisioningToken
    ).toBeUndefined();
  });
});

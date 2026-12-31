import { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import {
  configureProductLimits,
  documentCitations,
  documentLocationMatches,
  hadithCollectionIds,
  isDocumentAddress,
  isHadithCollection,
} from '@muminbook/core';
import {
  buildStudyConfig,
  buildStudyDocuments,
  studyFileNames,
  studyPassageIds,
  type StudyPassage,
  type StudySources,
} from '../seed/guided-study.js';
import {
  ensureGuidedStudy,
  type GuidedStudyServices,
} from '../services/guided-study.service.js';
import { GuidedStudyModel } from '../models/guided-study.model.js';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import SuhufModel from '../models/suhuf.model.js';
import { deleteSuhuf } from '../services/workspace.service.js';
import { openSource } from '../services/open-source.service.js';
import { deleteOwnedSuhufData } from '../services/account-workspaces.service.js';

function passage(source: string, uuid: number): StudyPassage {
  return {
    citation: {
      address: {
        source,
        edition: 'test-edition',
        kind: isHadithCollection(source)
          ? 'hadith'
          : source === 'ibn-kathir'
            ? 'commentary'
            : 'ayah',
        passage: String(uuid),
      },
      label: `${source} · ${uuid}`,
    },
    quotationText: `Fixture wording for ${source} ${uuid}`,
    uuid,
    title: source,
  };
}
const sources = Object.fromEntries(
  Object.entries(studyPassageIds).map(([source, uuid]) => [
    source,
    passage(source, uuid),
  ])
) as StudySources;

it('builds complete, repeatable study documents with exact quotations and valid reciprocal destinations', () => {
  const ids = studyFileNames.map(() => String(new Types.ObjectId()));
  const documents = buildStudyDocuments(ids, sources);
  expect(documents).toEqual(buildStudyDocuments(ids, sources));
  const references = documents.flatMap(({ draft }) =>
    documentCitations(draft.content)
  );
  const books = references.flatMap(({ citation: { address } }) =>
    'edition' in address ? [address.source] : []
  );
  expect(new Set(books)).toEqual(
    new Set(['indopak', 'sahih', 'ibn-kathir', ...hadithCollectionIds])
  );
  for (const source of [
    sources.indopak,
    sources.sahih,
    sources['sahih-bukhari'],
    sources['sunan-abi-dawud'],
    sources['sunan-al-nasai'],
  ]) {
    expect(references).toContainEqual(
      expect.objectContaining({
        citation: expect.objectContaining(source.citation),
        text: source.quotationText,
      })
    );
  }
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
  expect(documents.map(({ name }) => name)).toEqual([...studyFileNames]);
  const config = buildStudyConfig(String(new Types.ObjectId()), ids, sources);
  expect(config.layout?.connectionTabs).toHaveLength(4);
  expect(
    config.connectionHistory?.entries.map(({ source }) => source.source)
  ).toEqual(['ibn-kathir', 'sahih']);
  expect(Object.values(config.positions ?? {})).toContainEqual(
    expect.objectContaining({ id: 'ayah-193', uuid: 193 })
  );
  try {
    configureProductLimits({ maxSuhufFileTabs: 1 });
    const config = buildStudyConfig(String(new Types.ObjectId()), ids, sources);
    expect(config.panels.flatMap((panel) => panel.tabs ?? [])).toHaveLength(1);
    expect(config.layout?.isSplit).toBe(false);
  } finally {
    configureProductLimits();
  }
});

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
describe.skipIf(!mongoUri)('private Guided Study provisioning', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_guided_study_${randomUUID().replace(/-/g, '')}`,
    });
    await Promise.all([
      GuidedStudyModel.init(),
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
      resolvePassage: vi.fn<GuidedStudyServices['resolvePassage']>(
        async (source, uuid) => passage(source, uuid)
      ),
      provisionFiles: vi
        .fn<GuidedStudyServices['provisionFiles']>()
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
  it('retries partial provisioning with the same IDs, preserves edits and never recreates a deleted study', async () => {
    const owner = new Types.ObjectId();
    const other = new Types.ObjectId();
    const host = services();
    host.provisionFiles.mockRejectedValueOnce(new Error('interrupted'));
    await expect(ensureGuidedStudy(owner, host)).rejects.toThrow('interrupted');
    const marker = await GuidedStudyModel.findById(owner).lean();
    expect(marker?.completedAt).toBeUndefined();
    await ensureGuidedStudy(owner, host);
    expect(host.provisionFiles.mock.calls[0]).toEqual(
      host.provisionFiles.mock.calls[1]
    );
    expect(await SuhufModel.countDocuments({ userId: owner })).toBe(1);
    expect(await SuhufAnnotationModel.countDocuments({ owner })).toBe(5);
    expect(
      await SuhufAnnotationModel.findOne({ owner, type: 'bookmark' }).lean()
    ).toMatchObject({ source: 'indopak', uuid: 193 });
    await SuhufModel.updateOne(
      { _id: marker!.workspaceId },
      { title: 'My own notes' }
    );
    await ensureGuidedStudy(owner, host);
    expect((await SuhufModel.findById(marker!.workspaceId))?.title).toBe(
      'My own notes'
    );
    await ensureGuidedStudy(other, host);
    expect((await GuidedStudyModel.findById(other))?.fileIds).not.toEqual(
      marker?.fileIds
    );
    await deleteSuhuf(marker!.workspaceId, owner);
    expect(await SuhufAnnotationModel.countDocuments({ owner })).toBe(0);
    expect(await GuidedStudyModel.findById(owner).lean()).not.toHaveProperty(
      'fileIds'
    );
    await ensureGuidedStudy(owner, host);
    expect(await SuhufModel.countDocuments({ userId: owner })).toBe(0);
    const fileId = String(marker!.fileIds[0]);
    const reopened = await openSource(
      owner,
      { kind: 'file', source: fileId },
      async () => new Types.ObjectId(),
      async () => new Map([[fileId, false]])
    );
    expect(reopened.existing).toBe(false);
    expect(reopened.suhufId).not.toBe(String(marker!.workspaceId));
    expect(
      await SuhufAnnotationModel.countDocuments({
        workspaceId: reopened.suhufId,
      })
    ).toBe(0);
    await deleteOwnedSuhufData(owner);
    expect(await GuidedStudyModel.findById(owner)).toBeNull();
    expect(await SuhufAnnotationModel.countDocuments({ owner })).toBe(0);
    expect(await SuhufModel.countDocuments({ userId: other })).toBe(1);
  });
  it('defers provisioning if the window limit is reached or the required edition is unavailable', async () => {
    const owner = new Types.ObjectId();
    const host = services();
    host.hasCapacity.mockResolvedValueOnce(false);
    await ensureGuidedStudy(owner, host);
    expect(host.resolvePassage).not.toHaveBeenCalled();
    host.resolvePassage.mockImplementation(async (source, uuid) =>
      source === 'sunan-al-nasai' ? undefined : passage(source, uuid)
    );
    await ensureGuidedStudy(owner, host);
    expect(await GuidedStudyModel.findById(owner)).toBeNull();
    expect(host.provisionFiles).not.toHaveBeenCalled();
  });

  it('claims one provisioning operation during concurrent first opens', async () => {
    const owner = new Types.ObjectId();
    const host = services();
    await Promise.all([
      ensureGuidedStudy(owner, host),
      ensureGuidedStudy(owner, host),
    ]);
    expect(host.provisionFiles).toHaveBeenCalledOnce();
    expect(host.openWindow).toHaveBeenCalledOnce();
    expect(await SuhufModel.countDocuments({ userId: owner })).toBe(1);
    expect(await SuhufAnnotationModel.countDocuments({ owner })).toBe(5);
    expect(
      (await GuidedStudyModel.findById(owner))?.provisioningToken
    ).toBeUndefined();
  });
});

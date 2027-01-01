import { QuranDivisionType } from '@muminbook/core';
import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import SuhufModel, { type SuhufDocument } from '../models/suhuf.model.js';
import {
  detachDeletedFiles,
  removeWorkspaceFiles,
  resolveWorkspaceFiles,
} from '../services/workspace-files.service.js';

type Config = SuhufDocument['config'];
type Tab = NonNullable<Config['panels'][number]['tabs']>[number];

const deletedId = 'abcdef0123456789abcdef01';
const keptId = 'abcdef0123456789abcdef02';
const owner = new Types.ObjectId();
const key = (...parts: (string | number)[]) =>
  Buffer.from(JSON.stringify(parts)).toString('hex');
const position = { id: 'block-one', offset: 12 };
const file = (source: string): Tab => ({
  id: `file:${source}`,
  fileType: FileType.User,
  source,
});
const book: Tab = {
  id: 'book:indopak',
  fileType: FileType.Reading,
  source: 'indopak',
  division: { divisionType: QuranDivisionType.Surah, divisionNumber: 5 },
  divisionFilter: QuranDivisionType.Surah,
};

function configWithTabs(tabs: Tab[], active = tabs[0]): Config {
  return {
    panels: [
      {
        active: true,
        direction: Direction.Left,
        fileType: active?.fileType ?? FileType.None,
        source: active?.source,
        activeTabId: active?.id ?? null,
        tabs,
      },
    ],
  };
}

function workspace(config: Config) {
  return new SuhufModel({
    _id: new Types.ObjectId(),
    userId: owner,
    title: 'Study',
    config,
  });
}

beforeEach(() => vi.restoreAllMocks());

it('removes the deleted file, restores the next book tab, and preserves other positions', () => {
  const target = key('connections', 'file', deletedId.toUpperCase());
  const bookPosition = key('reading', 'indopak', 'surah', 5);
  const config: Config = {
    ...configWithTabs([file(deletedId.toUpperCase()), book, file(keptId)]),
    positions: {
      [key('file', deletedId)]: position,
      [target]: position,
      [bookPosition]: { id: 'ayah-5', offset: 0 },
      'invalid-key': position,
      [key('file', 123)]: position,
    },
    connectionTargets: {
      [target]: { kind: 'file', blockId: 'block-one' },
      [key('connections', 'file', keptId)]: {
        kind: 'file',
        blockId: 'block-two',
      },
    },
  };

  const result = removeWorkspaceFiles(config, new Set([deletedId]));
  expect(result.panels[0]).toMatchObject({
    activeTabId: book.id,
    fileType: FileType.Reading,
    source: book.source,
    division: book.division,
    divisionFilter: book.divisionFilter,
    tabs: [book, file(keptId)],
  });
  expect(result.positions).toEqual({
    [bookPosition]: { id: 'ayah-5', offset: 0 },
    'invalid-key': position,
    [key('file', 123)]: position,
  });
  expect(result.connectionTargets).toEqual({
    [key('connections', 'file', keptId)]: {
      kind: 'file',
      blockId: 'block-two',
    },
  });
  expect(config.panels[0].tabs).toHaveLength(3);
});

it('clears the active pane when its last tab was deleted', () => {
  expect(
    removeWorkspaceFiles(
      configWithTabs([file(deletedId)]),
      new Set([deletedId])
    )
  ).toEqual({
    panels: [
      {
        active: true,
        direction: Direction.Left,
        fileType: FileType.None,
        activeTabId: null,
        tabs: [],
      },
    ],
  });
});

it('leaves a trashed file recoverable and skips database writes when nothing is permanently gone', async () => {
  const original = workspace(configWithTabs([file(keptId), book]));
  const save = vi.spyOn(SuhufModel, 'findOneAndUpdate');
  const fileStates = vi.fn().mockResolvedValue(new Map([[keptId, true]]));

  await expect(
    resolveWorkspaceFiles(original, fileStates)
  ).resolves.toMatchObject({
    unavailableFileIds: [keptId],
    config: { panels: [{ activeTabId: `file:${keptId}` }] },
  });
  expect(fileStates).toHaveBeenCalledExactlyOnceWith(owner, [keptId]);
  expect(save).not.toHaveBeenCalled();
});

it('preserves a tab opened concurrently while removing a deleted file', async () => {
  const original = workspace(configWithTabs([file(deletedId), book]));
  const current = workspace(
    configWithTabs([file(deletedId), file(keptId), book])
  );
  current._id = original._id;
  const saved = workspace(configWithTabs([file(keptId), book]));
  const save = vi
    .spyOn(SuhufModel, 'findOneAndUpdate')
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(saved);
  const reload = vi.spyOn(SuhufModel, 'findOne').mockResolvedValue(current);
  const fileStates = vi.fn().mockResolvedValue(new Map([[keptId, false]]));

  await expect(
    resolveWorkspaceFiles(original, fileStates)
  ).resolves.toMatchObject({
    unavailableFileIds: [],
    config: { panels: [{ activeTabId: `file:${keptId}` }] },
  });
  expect(reload).toHaveBeenCalledExactlyOnceWith({
    _id: original._id,
    userId: owner,
  });
  expect(save).toHaveBeenLastCalledWith(
    { _id: original._id, userId: owner, config: { $eq: current.config } },
    {
      $set: {
        config: expect.objectContaining({
          panels: [expect.objectContaining({ activeTabId: `file:${keptId}` })],
        }),
        fileIds: [keptId],
      },
      $inc: { tabsRevision: 1 },
    },
    { returnDocument: 'after' }
  );
});

it('returns a conflict after repeated concurrent writes and stops if the workspace is deleted', async () => {
  const original = workspace(configWithTabs([file(deletedId)]));
  const save = vi.spyOn(SuhufModel, 'findOneAndUpdate').mockResolvedValue(null);
  const reload = vi.spyOn(SuhufModel, 'findOne').mockResolvedValue(original);
  const fileStates = vi.fn().mockResolvedValue(new Map());

  await expect(
    resolveWorkspaceFiles(original, fileStates)
  ).rejects.toMatchObject({ statusCode: 409 });
  expect(save).toHaveBeenCalledTimes(5);
  reload.mockResolvedValue(null);
  await expect(resolveWorkspaceFiles(original, fileStates)).resolves.toBeNull();
});

it('only detaches matching files from workspaces belonging to the supplied owner', async () => {
  const affected = workspace(configWithTabs([file(deletedId)]));
  const unaffected = workspace(configWithTabs([file(keptId)]));
  const find = vi.spyOn(SuhufModel, 'find').mockImplementation(() =>
    Object.assign(SuhufModel.where(), {
      async *cursor() {
        yield affected;
        yield unaffected;
      },
    })
  );
  const save = vi
    .spyOn(SuhufModel, 'findOneAndUpdate')
    .mockResolvedValue(workspace(configWithTabs([])));
  const pullStudyFiles = vi.spyOn(SuhufModel, 'updateMany').mockResolvedValue({
    acknowledged: true,
    matchedCount: 1,
    modifiedCount: 1,
    upsertedCount: 0,
    upsertedId: null,
  });

  await detachDeletedFiles(owner, []);
  expect(find).not.toHaveBeenCalled();
  expect(pullStudyFiles).not.toHaveBeenCalled();
  await detachDeletedFiles(owner, [deletedId.toUpperCase()]);
  expect(find).toHaveBeenCalledExactlyOnceWith({ userId: { $eq: owner } });
  expect(save).toHaveBeenCalledOnce();
  expect(save.mock.calls[0]?.[0]).toMatchObject({
    userId: owner,
    _id: affected._id,
  });
  expect(pullStudyFiles).toHaveBeenCalledExactlyOnceWith(
    { userId: { $eq: owner }, studyFileIds: { $in: [deletedId] } },
    { $pull: { studyFileIds: { $in: [deletedId] } } }
  );
});

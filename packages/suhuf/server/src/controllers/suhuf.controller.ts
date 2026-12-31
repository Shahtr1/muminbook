import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  CONFLICT,
  CREATED,
  NOT_FOUND,
  OK,
} from '@muminbook/server/constants/http';
import { getUserId } from '@muminbook/server/requestOwner';
import {
  createSuhuf,
  type CreateSuhufWindow,
} from '../services/create-suhuf.service.js';
import mongoose from 'mongoose';
import SuhufModel from '../models/suhuf.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { renameSuhuf } from '../services/rename-suhuf.service.js';
import { suhufConfigSchema } from '../schemas/suhuf-config.schema.js';
import {
  createSuhufSchema,
  titleSchema,
  workspaceIdSchema,
} from '../schemas/suhuf.schema.js';
import { guardWorkspaceTabUpdate } from '../services/suhuf-tab-limit.service.js';
import { workspaceFileIds } from '../services/file-ownership.service.js';
import { findFileWorkspace } from '../services/open-source.service.js';

import {
  resolveWorkspaceFiles,
  type GetOwnedFileStates,
} from '../services/workspace-files.service.js';

const legacyToolbarSetting = 'config.layout.showReadingToolbars';

export const createSuhufHandler = (createWindow: CreateSuhufWindow) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);

    const parsed = createSuhufSchema.parse(req.body);

    const { suhuf, windowId } = await createSuhuf(
      {
        userId,
        title: parsed.title,
      },
      createWindow
    );

    return res.status(CREATED).json({
      suhufId: suhuf._id,
      windowId,
    });
  });

export const createGetSuhufHandler = (getFileStates?: GetOwnedFileStates) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);

    const id = workspaceIdSchema.parse(req.params.id);

    const suhufId = new mongoose.Types.ObjectId(id);

    const suhuf = await SuhufModel.findOne(
      { _id: { $eq: suhufId }, userId },
      { [legacyToolbarSetting]: 0 }
    );

    appAssert(suhuf, NOT_FOUND, 'Suhuf not found');

    const workspace = getFileStates
      ? await resolveWorkspaceFiles(suhuf, getFileStates)
      : suhuf;
    appAssert(workspace, NOT_FOUND, 'Suhuf not found');
    return res.status(OK).json(workspace);
  });

export const renameSuhufHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);
  const { title } = titleSchema.parse(req.body);

  const id = workspaceIdSchema.parse(req.params.id);

  const { message } = await renameSuhuf(id, userId, title);

  return res.status(OK).json({ message });
});

export const createConfigSuhufHandler = (getFileStates?: GetOwnedFileStates) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    const id = workspaceIdSchema.parse(req.params.id);

    const {
      recitationAyah,
      layout,
      panels,
      positions,
      connectionTargets,
      connectionHistory,
      readingFiles,
      fileTreeFolders,
      tabsRevision = 0,
    } = suhufConfigSchema.parse(req.body);

    const update: Record<string, unknown> = {};

    // Merge layout fields instead of replacing entire object
    if (layout) {
      Object.entries(layout).forEach(([key, value]) => {
        update[`config.layout.${key}`] = value;
      });
    }

    if (panels) {
      update['config.panels'] = panels;
      update.fileIds = workspaceFileIds({ panels });
    }

    if (recitationAyah !== undefined) {
      update['config.recitationAyah'] = recitationAyah;
    }

    for (const [folderId, expanded] of Object.entries(fileTreeFolders ?? {})) {
      update[`config.fileTreeFolders.${folderId}`] = expanded;
    }

    for (const [key, position] of Object.entries(positions ?? {})) {
      update[`config.positions.${key}`] = position;
    }
    for (const [key, target] of Object.entries(connectionTargets ?? {})) {
      update[`config.connectionTargets.${key}`] = target;
    }
    if (connectionHistory)
      update['config.connectionHistory'] = connectionHistory;
    for (const [key, settings] of Object.entries(readingFiles ?? {})) {
      for (const [field, value] of Object.entries(settings)) {
        update[`config.readingFiles.${key}.${field}`] = value;
      }
    }

    const tabGuard =
      (panels || layout?.fileTabs || layout?.connectionTabs) &&
      (await guardWorkspaceTabUpdate(id, userId, { panels, layout }));
    if (layout?.fileTabs && !panels && tabGuard) {
      const previous = tabGuard['config.panels'];
      const storedPanels = '$eq' in previous ? previous.$eq : undefined;
      update.fileIds = workspaceFileIds({
        panels: storedPanels,
        layout,
      } as Partial<import('../models/suhuf.model.js').SuhufDocument['config']>);
    }
    if (
      getFileStates &&
      Array.isArray(update.fileIds) &&
      update.fileIds.length
    ) {
      const fileIds = update.fileIds as string[];
      const states = await getFileStates(userId, fileIds);
      for (const fileId of fileIds) {
        appAssert(states.has(fileId), NOT_FOUND, 'File not found');
        const owner = await findFileWorkspace(userId, fileId);
        appAssert(
          !owner || String(owner._id) === id,
          CONFLICT,
          'This file is already open in another Suhuf. Close its file tab there first.'
        );
      }
    }
    if (getFileStates && layout?.connectionTabs) {
      const fileIds = layout.connectionTabs
        .filter((tab) => tab.kind === 'file')
        .map((tab) => tab.source);
      const states = await getFileStates(userId, fileIds);
      const previous = await SuhufModel.findOne({
        _id: { $eq: id },
        userId: { $eq: userId },
      })
        .select('config.layout.connectionTabs')
        .lean();
      const existing = previous?.config?.layout?.connectionTabs ?? [];
      for (const fileId of fileIds) {
        appAssert(
          states.get(fileId) === false ||
            existing.some(
              (tab) => tab.kind === 'file' && tab.source === fileId
            ),
          NOT_FOUND,
          'File not found'
        );
      }
    }
    const updated = await SuhufModel.findOneAndUpdate(
      {
        _id: { $eq: id },
        userId,
        ...tabGuard,
        ...(tabGuard &&
          (tabsRevision === 0
            ? {
                $or: [
                  { tabsRevision: { $eq: 0 } },
                  { tabsRevision: { $exists: false } },
                ],
              }
            : { tabsRevision: { $eq: tabsRevision } })),
      },
      {
        $set: update,
        $unset: { [legacyToolbarSetting]: '' },
        ...(tabGuard && { $inc: { tabsRevision: 1 } }),
      },
      { new: true }
    ).catch((error: unknown) => {
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        appAssert(
          false,
          CONFLICT,
          'This file is already open in another Suhuf. Close its file tab there first.'
        );
      }
      throw error;
    });

    if (tabGuard)
      appAssert(
        updated,
        CONFLICT,
        'Suhuf tabs changed. Reload the workspace and try again.'
      );
    appAssert(updated, NOT_FOUND, 'Suhuf not found');

    const workspace = getFileStates
      ? await resolveWorkspaceFiles(updated, getFileStates)
      : updated;
    appAssert(workspace, NOT_FOUND, 'Suhuf not found');
    return res.status(OK).json(workspace);
  });

export const getSuhufHandler = createGetSuhufHandler();
export const configSuhufHandler = createConfigSuhufHandler();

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
import { createSuhufSchema, titleSchema } from '../schemas/suhuf.schema.js';
import { guardWorkspaceTabUpdate } from '../services/suhuf-tab-limit.service.js';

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

    const id = req.params.id as string;

    const suhufId = new mongoose.Types.ObjectId(id);

    const suhuf = await SuhufModel.findOne(
      { _id: suhufId, userId },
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

  const id = req.params.id as string;

  const { message } = await renameSuhuf(id, userId, title);

  return res.status(OK).json({ message });
});

export const createConfigSuhufHandler = (getFileStates?: GetOwnedFileStates) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    const id = req.params.id as string;

    const {
      recitationAyah,
      layout,
      panels,
      positions,
      readingFiles,
      fileTreeFolders,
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
    for (const [key, settings] of Object.entries(readingFiles ?? {})) {
      for (const [field, value] of Object.entries(settings)) {
        update[`config.readingFiles.${key}.${field}`] = value;
      }
    }

    const tabGuard =
      (panels || layout?.fileTabs) &&
      (await guardWorkspaceTabUpdate(id, userId, { panels, layout }));
    const updated = await SuhufModel.findOneAndUpdate(
      { _id: { $eq: id }, userId, ...tabGuard },
      { $set: update, $unset: { [legacyToolbarSetting]: '' } },
      { new: true }
    );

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

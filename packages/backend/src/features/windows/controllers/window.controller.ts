import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import { getUserId } from '../../../utils/getUserId.js';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import WindowModel from '../models/window.model.js';
import {
  deleteWindow,
  type WindowContentHandlers,
} from '../services/delete-window.service.js';

export const createGetWindowsHandler = (
  provision?: (userId: PrimaryId) => Promise<void>
) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    if (provision) {
      try {
        await provision(userId);
      } catch (error) {
        // A missing edition or interrupted provisioning must not prevent access to existing windows.
        console.warn(
          'Example Study provisioning will retry',
          error instanceof Error ? error.name : 'Unknown error'
        );
      }
    }

    const windows = await WindowModel.find({ userId })
      .sort({ updatedAt: -1 })
      .populate<{
        typeId: { _id: PrimaryId; title?: string } | null;
      }>('typeId', 'title _id');

    const orphanIds = windows
      .filter((window) => !window.typeId)
      .map((window) => window._id);
    if (orphanIds.length)
      await WindowModel.deleteMany({
        userId: { $eq: userId },
        _id: { $in: orphanIds },
      });
    return res.status(OK).json(windows.filter((window) => window.typeId));
  });
export const getWindowsHandler = createGetWindowsHandler();

export const createDeleteWindowHandler = (
  contentHandlers: WindowContentHandlers
) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    const id = req.params.id as string;

    await deleteWindow(id, userId, contentHandlers);

    return res.status(OK).json({ message: 'Window deleted successfully' });
  });

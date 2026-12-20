import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import { getUserId } from '../../../utils/getUserId.js';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import WindowModel from '../models/window.model.js';
import {
  deleteWindow,
  type WindowContentHandlers,
} from '../services/delete-window.service.js';

export const getWindowsHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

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

export const createDeleteWindowHandler = (
  contentHandlers: WindowContentHandlers
) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    const id = req.params.id as string;

    await deleteWindow(id, userId, contentHandlers);

    return res.status(OK).json({ message: 'Window deleted successfully' });
  });

import catchErrors from '../../utils/catchErrors.js';
import { OK } from '../../constants/http.js';
import { getUserId } from '../../utils/getUserId.js';
import type { PrimaryId } from '../../constants/ids.js';
import WindowModel from './window.model.js';
import {
  deleteWindow,
  type WindowContentHandlers,
} from './delete-window.service.js';

export const getWindowsHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const windows = await WindowModel.find({ userId })
    .sort({ updatedAt: -1 })
    .populate<{
      typeId: { _id: PrimaryId; title?: string } | null;
    }>('typeId', 'title _id');

  return res.status(OK).json(windows);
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

import { PrimaryId } from '../../constants/ids.js';
import WindowModel from './window.model.js';
import appAssert from '../../utils/appAssert.js';
import { INTERNAL_SERVER_ERROR, NOT_FOUND } from '../../constants/http.js';

export type WindowContentHandlers = ReadonlyMap<
  string,
  (contentId: PrimaryId, userId: PrimaryId) => Promise<unknown>
>;

export const deleteWindow = async (
  windowId: string,
  userId: PrimaryId,
  contentHandlers: WindowContentHandlers
) => {
  const window = await WindowModel.findOne({ _id: windowId, userId });
  appAssert(window, NOT_FOUND, 'Window not found');

  const deleteContent = contentHandlers.get(window.type);
  appAssert(
    deleteContent,
    INTERNAL_SERVER_ERROR,
    'Window type is not registered'
  );
  await deleteContent(window.typeId, userId);

  await WindowModel.deleteOne({ _id: window._id });
};

import { PrimaryId } from '@muminbook/server/constants/ids';
import SuhufModel from '../models/suhuf.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { INTERNAL_SERVER_ERROR } from '@muminbook/server/constants/http';

type CreateSuhufInput = {
  userId: PrimaryId;
  title?: string;
};

export type CreateSuhufWindow = (input: {
  userId: PrimaryId;
  suhufId: PrimaryId;
}) => Promise<PrimaryId>;

export const createSuhuf = async (
  { userId, title = 'Untitled Suhuf' }: CreateSuhufInput,
  createWindow: CreateSuhufWindow
) => {
  const suhuf = await SuhufModel.create({
    userId,
    title,
  });

  const windowId = await createWindow({ userId, suhufId: suhuf._id }).catch(
    async () => {
      await SuhufModel.findByIdAndDelete(suhuf._id);
      appAssert(
        false,
        INTERNAL_SERVER_ERROR,
        'Failed to create window for Suhuf'
      );
    }
  );

  appAssert(windowId, INTERNAL_SERVER_ERROR, 'Window creation failed');

  return { suhuf, windowId };
};

import { PrimaryId } from '@muminbook/server/constants/ids';
import SuhufModel from '../models/suhuf.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';

export const renameSuhuf = async (
  suhufId: string,
  userId: PrimaryId,
  newTitle: string
) => {
  const suhuf = await SuhufModel.findOne({ _id: { $eq: suhufId }, userId });
  appAssert(suhuf, NOT_FOUND, 'Suhuf not found');

  const conflict = await SuhufModel.findOne({
    title: { $eq: newTitle },
    userId,
  });

  appAssert(!conflict, CONFLICT, `A suhuf with this title already exists`);

  suhuf.title = newTitle;
  await suhuf.save();

  return {
    message: 'Renamed successfully',
  };
};

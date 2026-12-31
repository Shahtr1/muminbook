import type { PrimaryId } from '@muminbook/server/constants/ids';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import UserModel from '../../account/models/user.model.js';
import BookModel from '../models/book.model.js';

export async function listFavouriteBooks(userId: PrimaryId) {
  const user = await UserModel.findOne({ _id: { $eq: userId } })
    .select('+favouriteBooks')
    .lean();
  return user?.favouriteBooks ?? [];
}

export async function setFavouriteBook(
  userId: PrimaryId,
  source: string,
  saved: boolean
) {
  if (saved) {
    const exists = await BookModel.exists({ uuid: { $eq: source } });
    appAssert(exists, NOT_FOUND, 'Book not found');
  }
  const user = await UserModel.findOneAndUpdate(
    { _id: { $eq: userId } },
    saved
      ? { $addToSet: { favouriteBooks: source } }
      : { $pull: { favouriteBooks: { $eq: source } } },
    { returnDocument: 'after' }
  )
    .select('+favouriteBooks')
    .lean();
  return user?.favouriteBooks ?? [];
}

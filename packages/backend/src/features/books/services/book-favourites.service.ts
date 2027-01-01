import type { PrimaryId } from '@muminbook/server/constants/ids';
import { IBN_KATHIR_SOURCE } from '@muminbook/core';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import UserModel from '../../account/models/user.model.js';
import BookModel from '../models/book.model.js';

const starterFavourites = [
  'indopak',
  IBN_KATHIR_SOURCE,
  'sahih',
  'sahih-bukhari',
  'sahih-muslim',
  'jami-al-tirmidhi',
];

export async function listFavouriteBooks(userId: PrimaryId) {
  const user = await UserModel.findOne({ _id: { $eq: userId } })
    .select('+favouriteBooks')
    .lean();
  return user ? (user.favouriteBooks ?? starterFavourites) : [];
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
  // Only an absent field gets the starter books. An empty list is intentional.
  await UserModel.updateOne(
    { _id: { $eq: userId }, favouriteBooks: { $exists: false } },
    { $set: { favouriteBooks: starterFavourites } }
  );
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

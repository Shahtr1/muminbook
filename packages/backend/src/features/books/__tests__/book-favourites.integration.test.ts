import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import GenderType from '../../account/genderType.js';
import UserModel from '../../account/models/user.model.js';
import {
  listFavouriteBooks,
  setFavouriteBook,
} from '../services/book-favourites.service.js';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
const starterBooks = [
  'indopak',
  'ibn-kathir',
  'sahih',
  'sahih-bukhari',
  'sahih-muslim',
  'jami-al-tirmidhi',
];

describe.skipIf(!mongoUri)('account book favourites', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_favourites_${randomUUID().replace(/-/g, '')}`,
    });
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  function createUser(favouriteBooks?: string[]) {
    return UserModel.create({
      firstname: 'Library',
      lastname: 'Reader',
      dateOfBirth: new Date('1995-01-01'),
      gender: Object.values(GenderType)[0],
      email: `${randomUUID()}@example.test`,
      password: 'test-password',
      favouriteBooks,
    });
  }

  it('starts with the six ordered books and persists removals, including an empty list', async () => {
    const { _id } = await createUser();
    expect(await listFavouriteBooks(_id)).toEqual(starterBooks);
    await Promise.all([
      setFavouriteBook(_id, starterBooks[0], false),
      setFavouriteBook(_id, starterBooks[1], false),
    ]);
    expect(await listFavouriteBooks(_id)).toEqual(starterBooks.slice(2));
    for (const source of starterBooks.slice(2)) {
      await setFavouriteBook(_id, source, false);
    }
    expect(await listFavouriteBooks(_id)).toEqual([]);
  });

  it('preserves an existing list when reading and removing a saved book', async () => {
    const { _id } = await createUser(['sahih']);
    expect(await listFavouriteBooks(_id)).toEqual(['sahih']);
    expect(await setFavouriteBook(_id, 'sahih', false)).toEqual([]);
    expect(await listFavouriteBooks(_id)).toEqual([]);
  });
});

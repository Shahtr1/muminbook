import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import UserModel from '../models/user.model.js';
import { withAccountStorageWrite } from '../services/account-storage-write.service.js';

const uri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
const dbName = `muminbook_storage_test_${randomUUID().replace(/-/g, '')}`;
const StorageRecord = mongoose.model(
  'TestStorageRecord',
  new mongoose.Schema({ owner: mongoose.Schema.Types.ObjectId })
);

describe.skipIf(!uri)('account storage writes against MongoDB', () => {
  beforeAll(async () => {
    await mongoose.connect(uri!, { dbName });
    await Promise.all([UserModel.init(), StorageRecord.init()]);
  }, 45_000);

  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.name === dbName
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('lets concurrent writes claim the last slot only once and reuses a freed slot', async () => {
    const owner = new mongoose.Types.ObjectId();
    await UserModel.collection.insertOne({
      _id: owner,
      email: 'storage@example.test',
    });
    const insert = () =>
      withAccountStorageWrite(owner, async () => {
        if (await StorageRecord.exists({ owner })) return false;
        await StorageRecord.create({ owner });
        return true;
      });
    await expect(Promise.all([insert(), insert()])).resolves.toEqual(
      expect.arrayContaining([true, false])
    );
    await StorageRecord.deleteOne({ owner });
    await expect(insert()).resolves.toBe(true);
  });

  it('rolls back a rejected write on a replica set', async () => {
    const topology = await mongoose.connection
      .db!.admin()
      .command({ hello: 1 });
    if (!topology.setName) return;
    const owner = new mongoose.Types.ObjectId();
    await UserModel.collection.insertOne({
      _id: owner,
      email: 'rollback@example.test',
    });
    await expect(
      withAccountStorageWrite(owner, async () => {
        await StorageRecord.create({ owner });
        throw new Error('Cancel this save');
      })
    ).rejects.toThrow('Cancel this save');
    expect(await StorageRecord.exists({ owner })).toBeNull();
  });
});

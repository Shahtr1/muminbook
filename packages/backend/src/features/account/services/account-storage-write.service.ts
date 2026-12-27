import mongoose, { type mongo } from 'mongoose';
import type { AccountStorageWrite } from '@muminbook/server/requestOwner';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import UserModel from '../models/user.model.js';

mongoose.set('transactionAsyncLocalStorage', true);

const transactionSupport = new WeakMap<mongo.Db, Promise<boolean>>();
const localWrites = new Map<string, Promise<void>>();

export const withAccountStorageWrite: AccountStorageWrite = async (
  owner,
  write
) => {
  const database = mongoose.connection.db;
  if (!database) throw new Error('Storage database is unavailable');
  let supportsTransactions = transactionSupport.get(database);
  if (!supportsTransactions) {
    supportsTransactions = database
      .admin()
      .command({ hello: 1 })
      .then((response) =>
        Boolean(response.setName || response.msg === 'isdbgrid')
      )
      .catch((error) => {
        transactionSupport.delete(database);
        throw error;
      });
    transactionSupport.set(database, supportsTransactions);
  }
  if (await supportsTransactions) {
    return mongoose.connection.transaction(async () => {
      const account = await UserModel.updateOne(
        { _id: { $eq: owner } },
        { $inc: { storageWriteVersion: 1 } },
        { timestamps: false }
      );
      appAssert(account.matchedCount, NOT_FOUND, 'Account not found');
      return write();
    });
  }

  // Standalone MongoDB installations run a single application process.
  const key = String(owner);
  const previous = localWrites.get(key) ?? Promise.resolve();
  const operation = previous.then(write);
  const settled = operation.then(
    () => {},
    () => {}
  );
  localWrites.set(key, settled);
  try {
    return await operation;
  } finally {
    if (localWrites.get(key) === settled) localWrites.delete(key);
  }
};

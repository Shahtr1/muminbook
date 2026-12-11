import mongoose from 'mongoose';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  INTERNAL_SERVER_ERROR,
  NOT_FOUND,
} from '@muminbook/server/constants/http';

/**
 * Returns:
 *  - connected Db instance
 *  - normalized collection name (if provided)
 */
export async function getDbOrAssertCollection(
  collectionName?: string
): Promise<{ db: mongoose.mongo.Db; collectionName?: string }> {
  const db = mongoose.connection.db;

  appAssert(db, INTERNAL_SERVER_ERROR, 'Database not connected');

  if (!collectionName) {
    return { db };
  }

  // Normalize collection name (convert dash to underscore)
  const normalizedName = collectionName.replace(/-/g, '_');

  const collections = await db.listCollections().toArray();

  const exists = collections.some(
    (col) => col.name.toLowerCase() === normalizedName.toLowerCase()
  );

  appAssert(exists, NOT_FOUND, `Data of '${normalizedName}' not found.`);

  return { db, collectionName: normalizedName };
}

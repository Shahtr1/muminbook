import mongoose from 'mongoose';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import type { z } from 'zod';
import type { openSourceSchema } from '../schemas/suhuf.schema.js';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import { createSuhuf, type CreateSuhufWindow } from './create-suhuf.service.js';
import type { GetOwnedFileStates } from './workspace-files.service.js';
import {
  readyFileWorkspace,
  type HasSuhufWindow,
} from './opening-workspace.service.js';

export { findFileWorkspace } from './file-ownership.service.js';

export async function openSource(
  userId: PrimaryId,
  source: z.infer<typeof openSourceSchema>,
  createWindow: CreateSuhufWindow,
  getFileStates: GetOwnedFileStates,
  hasWindow?: HasSuhufWindow
) {
  const fileId =
    source.kind === 'file' ? source.source.toLowerCase() : undefined;
  if (fileId) {
    const states = await getFileStates(userId, [fileId]);
    appAssert(states.get(fileId) === false, NOT_FOUND, 'File not found');
    const owner = await readyFileWorkspace(userId, fileId, hasWindow);
    if (owner) {
      return { suhufId: String(owner._id), existing: true };
    }
  }
  const fileType = fileId ? FileType.User : FileType.Reading;
  const id = `${fileId ? 'file' : 'book'}:${fileId ?? source.source}`;
  const division = source.kind === 'book' ? source.division : undefined;
  const ayahUuid = source.kind === 'book' ? source.ayahUuid : undefined;
  const positionKey =
    division && ayahUuid !== undefined
      ? Buffer.from(
          JSON.stringify([
            fileType,
            source.source,
            division.divisionType,
            division.divisionNumber,
          ])
        ).toString('hex')
      : undefined;
  try {
    const { suhuf } = await createSuhuf(
      {
        userId,
        title: source.name ?? 'Untitled Suhuf',
        config: {
          ...(positionKey && {
            positions: {
              [positionKey]: {
                id: `ayah-${ayahUuid}`,
                uuid: ayahUuid,
                word: 0,
                offset: 0,
              },
            },
          }),
          panels: [
            {
              direction: Direction.Left,
              active: true,
              fileType,
              source: fileId ?? source.source,
              ...(division && {
                division,
                divisionFilter: division.divisionType,
              }),
              activeTabId: id,
              tabs: [
                {
                  id,
                  fileType,
                  source: fileId ?? source.source,
                  ...(division && {
                    division,
                    divisionFilter: division.divisionType,
                  }),
                  ...(source.name && { name: source.name }),
                },
              ],
            },
            {
              direction: Direction.Right,
              active: false,
              fileType: FileType.None,
              tabs: [],
              activeTabId: null,
            },
          ],
        },
      },
      createWindow
    );
    return { suhufId: String(suhuf._id), existing: false };
  } catch (error) {
    if (
      fileId &&
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    ) {
      const owner = await readyFileWorkspace(userId, fileId, hasWindow);
      appAssert(owner, CONFLICT, 'The file changed while opening. Try again.');
      return { suhufId: String(owner._id), existing: true };
    }
    throw error;
  }
}

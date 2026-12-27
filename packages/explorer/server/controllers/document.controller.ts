import { NOT_FOUND, OK } from '@muminbook/server/constants/http';
import {
  getUserId,
  type AccountStorageWrite,
} from '@muminbook/server/requestOwner';
import appAssert from '@muminbook/server/utils/appAssert';
import catchErrors from '@muminbook/server/utils/catchErrors';
import mongoose from 'mongoose';
import { documentSaveSchema } from '../schemas/document.schema.js';
import { checkResourceCapacity } from '../services/resource-capacity.service.js';
import {
  getDocument,
  getDocumentBacklinks,
  saveDocument,
  type VerifyBookPassage,
} from '../services/document.service.js';

function documentId(id: unknown) {
  appAssert(
    typeof id === 'string' && mongoose.isObjectIdOrHexString(id),
    NOT_FOUND,
    'Document not found'
  );
  return new mongoose.Types.ObjectId(id);
}

export const getDocumentHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);
  res.set('Cache-Control', 'no-store');
  return res
    .status(OK)
    .json(await getDocument(documentId(req.params.id), userId));
});

export const getDocumentBacklinksHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);
  res.set('Cache-Control', 'no-store');
  return res
    .status(OK)
    .json(await getDocumentBacklinks(documentId(req.params.id), userId));
});

export const createSaveDocumentHandler = (
  verifyPassage?: VerifyBookPassage,
  withStorageWrite?: AccountStorageWrite
) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    res.set('Cache-Control', 'no-store');
    const id = documentId(req.params.id);
    const draft = documentSaveSchema.parse(req.body);
    const saved = withStorageWrite
      ? await withStorageWrite(userId, () =>
          saveDocument(
            id,
            userId,
            draft,
            verifyPassage,
            checkResourceCapacity(userId)
          )
        )
      : await saveDocument(id, userId, draft, verifyPassage);
    return res.status(OK).json(saved);
  });

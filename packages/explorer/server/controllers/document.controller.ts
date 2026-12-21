import { NOT_FOUND, OK } from '@muminbook/server/constants/http';
import { getUserId } from '@muminbook/server/requestOwner';
import appAssert from '@muminbook/server/utils/appAssert';
import catchErrors from '@muminbook/server/utils/catchErrors';
import mongoose from 'mongoose';
import { documentSaveSchema } from '../schemas/document.schema.js';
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

export const createSaveDocumentHandler = (verifyPassage?: VerifyBookPassage) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);
    res.set('Cache-Control', 'no-store');
    return res
      .status(OK)
      .json(
        await saveDocument(
          documentId(req.params.id),
          userId,
          documentSaveSchema.parse(req.body),
          verifyPassage
        )
      );
  });

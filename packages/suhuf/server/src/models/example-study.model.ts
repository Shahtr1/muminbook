import mongoose from 'mongoose';
import type { PrimaryId } from '@muminbook/server/constants/ids';

export interface ExampleStudy {
  _id: PrimaryId;
  workspaceId: PrimaryId;
  windowId: PrimaryId;
  folderId: PrimaryId;
  fileIds: PrimaryId[];
  annotationIds: PrimaryId[];
  completedAt?: Date;
  provisioningToken?: PrimaryId;
  provisioningUntil?: Date;
}

const objectId = mongoose.Schema.Types.ObjectId;
export const ExampleStudyModel = mongoose.model<ExampleStudy>(
  'SuhufExampleStudy',
  new mongoose.Schema<ExampleStudy>({
    _id: { type: objectId, required: true },
    workspaceId: { type: objectId, required: true },
    windowId: { type: objectId, required: true },
    folderId: { type: objectId, required: true },
    fileIds: { type: [objectId], required: true },
    annotationIds: { type: [objectId], required: true },
    completedAt: Date,
    provisioningToken: objectId,
    provisioningUntil: Date,
  })
);

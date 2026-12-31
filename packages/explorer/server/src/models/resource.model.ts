import mongoose from 'mongoose';
import type { NativeDocument } from '@muminbook/core';
import ResourceType from '../resourceType.js';
import { PrimaryId } from '@muminbook/server/constants/ids';

export interface ResourceDocument extends mongoose.Document {
  userId: PrimaryId;
  name: string;
  type: ResourceType;
  path: string;
  parent?: PrimaryId | null;
  fileFormat?: 'document';
  documentContent?: NativeDocument;
  citationTargets?: { key: string; blockId: string; excerpt?: string }[];
  pinned: boolean;
  accessedAt?: Date;
  deleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const resourceSchema = new mongoose.Schema<ResourceDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      required: true,
    },
    name: { type: String, required: true },
    type: {
      type: String,
      enum: Object.values(ResourceType),
      required: true,
    },
    path: { type: String, required: true, index: true },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      default: null,
      index: true,
    },
    fileFormat: { type: String, enum: ['document'] },
    documentContent: { type: mongoose.Schema.Types.Mixed },
    citationTargets: {
      type: [
        new mongoose.Schema(
          { key: String, blockId: String, excerpt: String },
          { _id: false }
        ),
      ],
      default: undefined,
    },
    pinned: { type: Boolean, default: false },
    accessedAt: { type: Date },
    deleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true }
);

resourceSchema.index({ userId: 1, 'citationTargets.key': 1, deleted: 1 });

const ResourceModel = mongoose.model<ResourceDocument>(
  'Resource',
  resourceSchema
);

export default ResourceModel;

import mongoose, { Schema } from 'mongoose';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { hadithSections, type HadithSection } from '@muminbook/core';

export interface SuhufAnnotation extends mongoose.Document {
  _id: PrimaryId;
  owner: PrimaryId;
  workspaceId: PrimaryId;
  source: string;
  edition: string;
  kind: string;
  passage: string;
  uuid: number;
  label: string;
  selectedText: string;
  offset: number;
  textOffset?: number;
  section?: HadithSection;
  color: 'yellow';
  comment: string;
  requestId?: string;
  type?: 'annotation' | 'bookmark';
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<SuhufAnnotation>(
  {
    owner: { type: Schema.Types.ObjectId, required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, required: true },
    source: { type: String, required: true },
    edition: { type: String, required: true },
    kind: { type: String, required: true },
    passage: { type: String, required: true },
    uuid: { type: Number, required: true },
    label: { type: String, required: true },
    selectedText: { type: String, required: true },
    offset: { type: Number, required: true },
    textOffset: Number,
    section: { type: String, enum: hadithSections },
    color: { type: String, required: true },
    comment: { type: String, default: '' },
    requestId: String,
    type: {
      type: String,
      enum: ['annotation', 'bookmark'],
      default: 'annotation',
    },
  },
  { timestamps: true }
);

schema.index({ owner: 1, workspaceId: 1, source: 1, uuid: 1, createdAt: -1 });
schema.index({ owner: 1, workspaceId: 1, _id: -1 });
schema.index({ owner: 1, workspaceId: 1, source: 1, _id: -1 });
schema.index(
  { owner: 1, workspaceId: 1, requestId: 1 },
  { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } }
);
schema.index(
  { owner: 1, workspaceId: 1, source: 1, uuid: 1, type: 1 },
  { unique: true, partialFilterExpression: { type: 'bookmark' } }
);

export const SuhufAnnotationModel = mongoose.model<SuhufAnnotation>(
  'SuhufAnnotation',
  schema
);

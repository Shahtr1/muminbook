import mongoose, { Schema } from 'mongoose';
import type { PrimaryId } from '@muminbook/server/constants/ids';

export interface SuhufAnnotation extends mongoose.Document {
  owner: PrimaryId;
  source: string;
  edition: string;
  kind: string;
  passage: string;
  uuid: number;
  label: string;
  selectedText: string;
  offset: number;
  textOffset?: number;
  color: 'yellow';
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<SuhufAnnotation>(
  {
    owner: { type: Schema.Types.ObjectId, required: true, index: true },
    source: { type: String, required: true },
    edition: { type: String, required: true },
    kind: { type: String, required: true },
    passage: { type: String, required: true },
    uuid: { type: Number, required: true },
    label: { type: String, required: true },
    selectedText: { type: String, required: true },
    offset: { type: Number, required: true },
    textOffset: Number,
    color: { type: String, required: true },
    comment: { type: String, default: '' },
  },
  { timestamps: true }
);

schema.index({ owner: 1, source: 1, uuid: 1, createdAt: -1 });
schema.index({ owner: 1, _id: -1 });
schema.index({ owner: 1, source: 1, _id: -1 });

export const SuhufAnnotationModel = mongoose.model<SuhufAnnotation>(
  'SuhufAnnotation',
  schema
);

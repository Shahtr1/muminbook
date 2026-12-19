import mongoose, { Document, Schema } from 'mongoose';
import type {
  BookDescriptionOrigin,
  BookSourceMetadata,
} from '@muminbook/core';

export interface BookDocument extends Document {
  uuid: string;
  order: number;
  label: string;
  coverColor: string;
  description: string;
  pageText: string;
  image: string;
  author: string;
  sourceMetadata?: BookSourceMetadata;
  descriptionOrigin?: BookDescriptionOrigin;
  createdAt: Date;
  updatedAt: Date;
}

const sourceMetadataSchema = new Schema<BookSourceMetadata>(
  {
    provider: { type: String, required: true, enum: ['quran-foundation'] },
    resourceGroup: {
      type: String,
      required: true,
      enum: ['quran_core', 'translations', 'tafsirs'],
    },
    resourceId: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isSafeInteger,
    },
    language: { type: String, required: true },
    direction: { type: String, required: true, enum: ['ltr', 'rtl'] },
  },
  { _id: false }
);

const BookSchema = new Schema<BookDocument>(
  {
    uuid: {
      type: String,
      required: true,
    },
    order: {
      type: Number,
      required: true,
      index: true,
    },
    label: {
      type: String,
      required: true,
    },
    coverColor: {
      type: String,
      required: true,
    },
    author: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    descriptionOrigin: { type: String, enum: ['editorial', 'provider'] },
    sourceMetadata: sourceMetadataSchema,
    image: {
      type: String,
      required: true,
    },
    pageText: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

BookSchema.index({ uuid: 1 }, { unique: true });

// Keep the existing MongoDB collection so deployed catalogs require no migration.
const BookModel = mongoose.model<BookDocument>('Book', BookSchema, 'readings');

export default BookModel;

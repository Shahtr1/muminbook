import mongoose, { Document, Schema } from 'mongoose';

export interface BookDocument extends Document {
  uuid: string;
  order: number;
  label: string;
  coverColor: string;
  description: string;
  pageText: string;
  image: string;
  author: string;
  createdAt: Date;
  updatedAt: Date;
}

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
      required: true,
    },
    image: {
      type: String,
      required: true,
    },
    pageText: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

BookSchema.index({ uuid: 1 }, { unique: true });

// Keep the existing MongoDB collection so deployed catalogs require no migration.
const BookModel = mongoose.model<BookDocument>('Book', BookSchema, 'readings');

export default BookModel;

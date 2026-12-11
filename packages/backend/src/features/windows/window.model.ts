import mongoose from 'mongoose';
import { PrimaryId } from '@muminbook/server/constants/ids';

export interface WindowDocument extends mongoose.Document {
  userId: PrimaryId;
  type: string;
  typeId: PrimaryId;
  createdAt: Date;
  updatedAt: Date;
}

const windowSchema = new mongoose.Schema<WindowDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
    },
    typeId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'type',
    },
  },
  { timestamps: true }
);

const WindowModel = mongoose.model<WindowDocument>(
  'Window',
  windowSchema,
  'windows'
);

export default WindowModel;

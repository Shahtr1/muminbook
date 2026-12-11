import mongoose from 'mongoose';
import { thirtyDaysFromNow } from '@muminbook/core';
import { PrimaryId } from '@muminbook/server/constants/ids';

export interface SessionDocument extends mongoose.Document {
  userId: PrimaryId;
  userAgent?: string;
  sessionVersion?: string;
  createdAt: Date;
  expiresAt: Date;
}

const sessionSchema = new mongoose.Schema<SessionDocument>({
  userId: {
    ref: 'User',
    type: mongoose.Schema.Types.ObjectId,
    index: true,
  },
  userAgent: { type: String },
  sessionVersion: { type: String },
  createdAt: { type: Date, required: true, default: Date.now() },
  expiresAt: { type: Date, default: thirtyDaysFromNow, expires: 0 },
});

const SessionModel = mongoose.model<SessionDocument>('Session', sessionSchema);
export default SessionModel;

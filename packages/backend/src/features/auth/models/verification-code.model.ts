import mongoose from 'mongoose';
import VerificationCodeType from '../verificationCodeType.js';
import { PrimaryId } from '@muminbook/server/constants/ids';

export interface VerificationCodeDocument extends mongoose.Document {
  userId: PrimaryId;
  tokenHash: string;
  type: VerificationCodeType;
  expiresAt: Date;
  createdAt: Date;
  sessionVersion?: string;
}

const verificationCodeSchema = new mongoose.Schema<VerificationCodeDocument>({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: Object.values(VerificationCodeType),
    required: true,
  },
  createdAt: { type: Date, required: true, default: Date.now() },
  sessionVersion: { type: String },
  tokenHash: { type: String, required: true, unique: true, sparse: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

const VerificationCodeModel = mongoose.model<VerificationCodeDocument>(
  'VerificationCode',
  verificationCodeSchema,
  'verification_codes'
);

export default VerificationCodeModel;

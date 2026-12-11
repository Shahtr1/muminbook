import { createHash, randomBytes } from 'node:crypto';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import VerificationCodeModel from './models/verification-code.model.js';
import VerificationCodeType from './verificationCodeType.js';

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

export async function issueVerificationToken(
  userId: PrimaryId,
  type: VerificationCodeType,
  expiresAt: Date,
  sessionVersion?: string
) {
  const token = randomBytes(32).toString('hex');
  await VerificationCodeModel.create({
    userId,
    type,
    expiresAt,
    ...(sessionVersion === undefined ? {} : { sessionVersion }),
    tokenHash: hashToken(token),
  });
  return token;
}

export function consumeVerificationToken(
  token: string,
  type: VerificationCodeType
) {
  return VerificationCodeModel.findOneAndDelete({
    tokenHash: hashToken(token),
    type,
    expiresAt: { $gt: new Date() },
  });
}

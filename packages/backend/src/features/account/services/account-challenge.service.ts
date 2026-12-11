import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import { mongo } from 'mongoose';
import {
  BAD_REQUEST,
  INTERNAL_SERVER_ERROR,
  TOO_MANY_REQUESTS,
} from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import { JWT_SECRET } from '../../../constants/env.js';
import { sendMail } from '../../../utils/sendMail.js';
import AccountChallengeModel from '../models/account-challenge.model.js';
import { accountNoticeTemplate } from '../../auth/emailTemplates.js';

const actionLabels = {
  'deactivate-account': 'deactivate your Muminbook account',
  'delete-account': 'permanently delete your Muminbook account',
  'verify-backup-email': 'verify your Muminbook backup email',
  'recover-account': 'recover your Muminbook account',
  'verify-new-email': 'verify your new Muminbook email',
};
export type ChallengePurpose = keyof typeof actionLabels;
type Request = {
  userId: PrimaryId;
  sessionVersion?: string | null;
  purpose: ChallengePurpose;
};

const codeDigest = (salt: string, code: string) =>
  createHmac('sha256', JWT_SECRET).update(salt).update(code).digest();

export async function sendAccountChallenge({
  userId,
  sessionVersion,
  purpose,
  address,
}: Request & { address: string }) {
  const now = new Date();
  const code = randomInt(1_000_000).toString().padStart(6, '0');
  const salt = randomBytes(16).toString('hex');
  try {
    await AccountChallengeModel.updateOne(
      { userId: { $eq: userId }, purpose, retryAt: { $lte: now } },
      {
        $set: {
          address,
          sessionVersion: sessionVersion ?? null,
          salt,
          digest: codeDigest(salt, code).toString('hex'),
          remainingAttempts: 5,
          retryAt: new Date(now.getTime() + 60_000),
          expiresAt: new Date(now.getTime() + 10 * 60_000),
        },
        $unset: { consumedAt: 1 },
      },
      { upsert: true }
    );
  } catch (error) {
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      appAssert(
        false,
        TOO_MANY_REQUESTS,
        'Wait one minute before requesting another code'
      );
    }
    throw error;
  }

  const action = actionLabels[purpose];
  const message = `Use this code to ${action}. It expires in 10 minutes.`;
  const { data } = await sendMail({
    to: address,
    ...accountNoticeTemplate(`Your Muminbook code to ${action}`, [message], {
      heading: 'Your confirmation code',
      code,
      note: 'If you didn’t request this code, you can ignore this email.',
    }),
  });
  appAssert(
    data?.id,
    INTERNAL_SERVER_ERROR,
    'The confirmation email could not be sent'
  );
}

export async function consumeAccountChallenge({
  userId,
  sessionVersion,
  purpose,
  code,
}: Request & { code: string }) {
  const challenge = await AccountChallengeModel.findOneAndUpdate(
    {
      userId: { $eq: userId },
      purpose,
      sessionVersion: sessionVersion ?? null,
      remainingAttempts: { $gt: 0 },
      expiresAt: { $gt: new Date() },
    },
    { $inc: { remainingAttempts: -1 } },
    { returnDocument: 'before' }
  );
  appAssert(
    challenge &&
      timingSafeEqual(
        Buffer.from(challenge.digest, 'hex'),
        codeDigest(challenge.salt, code)
      ),
    BAD_REQUEST,
    'This code is invalid or expired'
  );
  const used = await AccountChallengeModel.updateOne(
    {
      _id: challenge._id,
      salt: { $eq: challenge.salt },
      consumedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        remainingAttempts: 0,
        expiresAt: challenge.retryAt,
        consumedAt: new Date(),
      },
    }
  );
  // An operation can win consumption once. Keeping the row until retryAt
  // preserves the resend cooldown after a successful confirmation.
  appAssert(
    used.modifiedCount === 1,
    BAD_REQUEST,
    'This code is invalid or expired'
  );
  return challenge.address;
}

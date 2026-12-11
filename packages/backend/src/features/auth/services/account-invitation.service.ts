import { createHash, randomBytes } from 'node:crypto';
import { mongo } from 'mongoose';
import {
  BAD_REQUEST,
  CONFLICT,
  INTERNAL_SERVER_ERROR,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { APP_ORIGIN } from '../../../constants/env.js';
import { sendMail } from '../../../utils/sendMail.js';
import UserModel from '../../account/models/user.model.js';
import AdminAuditModel from '../../admin/models/admin-audit.model.js';
import { auditAdminAction } from '../../admin/services/admin-audit.service.js';
import AccountInvitationModel from '../models/account-invitation.model.js';

const digest = (token: string) =>
  createHash('sha256').update(token).digest('hex');

export function listAccountInvitations() {
  return AccountInvitationModel.find(
    {},
    { email: 1, createdAt: 1, expiresAt: 1, acceptedAt: 1 }
  )
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
}

export async function inviteAccount(actorId: PrimaryId, email: string) {
  const now = new Date();
  appAssert(
    !(await UserModel.exists({ email: { $eq: email } }).collation({
      locale: 'en',
      strength: 2,
    })),
    CONFLICT,
    'An account already uses that email'
  );
  const token = randomBytes(32).toString('hex');
  const tokenHash = digest(token);
  const expiresAt = new Date(now.getTime() + 2 * 86_400_000);

  return auditAdminAction({ actorId, action: 'invite' }, async (auditId) => {
    try {
      const invitation = await AccountInvitationModel.findOneAndUpdate(
        { email: { $eq: email }, expiresAt: { $lte: now }, acceptedAt: null },
        { $set: { tokenHash, expiresAt } },
        { upsert: true, returnDocument: 'after' }
      );
      appAssert(
        invitation,
        INTERNAL_SERVER_ERROR,
        'The invitation could not be saved'
      );
      await AdminAuditModel.updateOne(
        { _id: auditId },
        { $set: { targetId: invitation._id } }
      );
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        appAssert(
          false,
          CONFLICT,
          'An invitation already exists for that email'
        );
      }
      throw error;
    }

    const url = `${APP_ORIGIN}/register?invite=${token}`;
    try {
      const { data } = await sendMail({
        to: email,
        subject: 'You’re invited to Muminbook',
        text: `Create your Muminbook account: ${url}\n\nThis invitation expires in two days.`,
        html: `<p>You’re invited to Muminbook.</p><p><a href="${url}">Create your account</a></p><p>This invitation expires in two days.</p>`,
      });
      appAssert(
        data?.id,
        INTERNAL_SERVER_ERROR,
        'The invitation could not be sent'
      );
    } catch (error) {
      await AccountInvitationModel.updateOne(
        { email: { $eq: email }, tokenHash: { $eq: tokenHash } },
        { $set: { expiresAt: now }, $unset: { tokenHash: 1 } }
      );
      throw error;
    }
  });
}

export async function getSignupInvitation(email: string, token: string) {
  const invitation = await AccountInvitationModel.findOne({
    email: { $eq: email },
    tokenHash: { $eq: digest(token) },
    acceptedAt: null,
    expiresAt: { $gt: new Date() },
  });
  appAssert(
    invitation,
    BAD_REQUEST,
    'This invitation is invalid or expired. Use the invited email address'
  );
  return invitation;
}

export async function acceptSignupInvitation(
  invitationId: PrimaryId,
  userId: PrimaryId
) {
  await AccountInvitationModel.updateOne(
    { _id: invitationId, acceptedAt: null },
    { $set: { acceptedAt: new Date(), userId }, $unset: { tokenHash: 1 } }
  );
  await AdminAuditModel.updateMany(
    { targetId: invitationId, action: 'invite' },
    { $set: { targetId: userId } }
  );
}

import { randomUUID } from 'node:crypto';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import UserModel from '../../account/models/user.model.js';
import SessionModel from '../../account/models/session.model.js';
import { sendAccountEmail } from '../../auth/services/account-email.service.js';
import VerificationCodeType from '../../auth/verificationCodeType.js';
import { auditAdminAction } from './admin-audit.service.js';

export const supportActions = [
  'send-verification',
  'send-password-reset',
  'revoke-sessions',
] as const;
type SupportAction = (typeof supportActions)[number];

export function performAdminSupportAction(
  actorId: PrimaryId,
  targetId: PrimaryId,
  action: SupportAction
) {
  return auditAdminAction({ actorId, action, targetId }, async () => {
    if (action === 'revoke-sessions') {
      const previous = await UserModel.findOneAndUpdate(
        { _id: targetId },
        { $set: { sessionVersion: randomUUID() } },
        { returnDocument: 'before' }
      );
      appAssert(previous, NOT_FOUND, 'User not found');
      await SessionModel.deleteMany({
        userId: targetId,
        sessionVersion: previous.sessionVersion ?? null,
      });
      return;
    }

    const user = await UserModel.findById(targetId, {
      email: 1,
      verified: 1,
      accountStatus: 1,
      sessionVersion: 1,
    });
    appAssert(user, NOT_FOUND, 'User not found');
    appAssert(
      user.accountStatus !== 'deleting',
      CONFLICT,
      'This account is being deleted'
    );
    if (action === 'send-verification') {
      appAssert(!user.verified, CONFLICT, 'This email is already verified');
      await sendAccountEmail(user, VerificationCodeType.EmailVerification);
    } else {
      await sendAccountEmail(user, VerificationCodeType.PasswordReset);
    }
  });
}

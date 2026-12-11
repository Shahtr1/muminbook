import { randomUUID } from 'node:crypto';
import {
  CONFLICT,
  NOT_FOUND,
  UNAUTHORIZED,
} from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import { ADMIN_EMAIL } from '../../../constants/env.js';
import { sendMail } from '../../../utils/sendMail.js';
import UserModel from '../../account/models/user.model.js';
import { ensureRegularAccount } from '../../account/services/account-lifecycle.service.js';
import { requestAccountDeletion } from '../../account/services/account-deletion.service.js';
import { auditAdminAction } from './admin-audit.service.js';

export const adminAccountStates = ['suspend', 'restore', 'delete'] as const;
type StateAction = (typeof adminAccountStates)[number];

export function changeAdminAccountState(
  actorId: PrimaryId,
  targetId: PrimaryId,
  params: { action: StateAction; reason?: string; password?: string }
) {
  const { action, reason, password } = params;
  return auditAdminAction({ actorId, targetId, action, reason }, async () => {
    await ensureRegularAccount(targetId);
    const user = await UserModel.findById(targetId);
    appAssert(user, NOT_FOUND, 'User not found');
    const status = user.accountStatus ?? 'active';
    appAssert(status !== 'deleting', CONFLICT, 'This account is being deleted');
    if (action === 'delete') {
      const admin = await UserModel.findById(actorId);
      appAssert(
        password && admin && (await admin.comparePassword(password)),
        UNAUTHORIZED,
        'The admin password is incorrect'
      );
      await requestAccountDeletion(user);
    } else {
      appAssert(
        action === 'restore' ? status === 'suspended' : status !== 'suspended',
        CONFLICT,
        'The account status changed. Refresh and try again'
      );
      const nextStatus =
        action === 'restore'
          ? (user.statusBeforeSuspension ?? 'active')
          : 'suspended';
      const changed = await UserModel.updateOne(
        {
          _id: targetId,
          accountStatus: user.accountStatus ?? null,
          sessionVersion: user.sessionVersion ?? null,
        },
        {
          $set: {
            accountStatus: nextStatus,
            sessionVersion: randomUUID(),
            ...(action === 'suspend' ? { statusBeforeSuspension: status } : {}),
          },
          ...(action === 'restore'
            ? { $unset: { statusBeforeSuspension: 1 } }
            : {}),
        }
      );
      appAssert(
        changed.modifiedCount === 1,
        CONFLICT,
        'The account status changed. Refresh and try again'
      );
    }

    const subjects = {
      suspend: 'Your Muminbook account was suspended',
      restore: 'Your Muminbook suspension was lifted',
      delete: 'Your Muminbook account is being deleted',
    };
    const subject = subjects[action];
    const support = `If you have questions or want us to review this decision, contact ${ADMIN_EMAIL}.`;
    const text = [subject, reason, support].filter(Boolean).join('\n\n');
    const html = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .split('\n\n')
      .map((line) => `<p>${line}</p>`)
      .join('');

    try {
      const { data } = await sendMail({ to: user.email, subject, text, html });
      if (data?.id) return { emailSent: true };
    } catch {
      // The account state is already saved. Report the delivery failure separately.
    }
    return { emailSent: false };
  });
}

import { CREATED, OK } from '@muminbook/server/constants/http';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { z } from 'zod';
import { emailSchema } from '../../auth/schemas/auth.schema.js';
import {
  inviteAccount,
  listAccountInvitations,
} from '../../auth/services/account-invitation.service.js';

export const listInvitationsHandler = catchErrors(async (_req, res) => {
  const invitations = await listAccountInvitations();
  const now = new Date();
  res.status(OK).json(
    invitations.map((invitation) => ({
      ...invitation,
      status: invitation.acceptedAt
        ? 'accepted'
        : invitation.expiresAt > now
          ? 'pending'
          : 'expired',
    }))
  );
});

export const inviteUserHandler = catchErrors(async (req, res) => {
  const { email } = z.object({ email: emailSchema }).parse(req.body);
  await inviteAccount(req.userId!, email.toLowerCase());
  res.status(CREATED).json({ message: 'Invitation sent' });
});

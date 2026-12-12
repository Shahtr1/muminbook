import { CREATED, OK } from '@muminbook/server/constants/http';
import { getUserId } from '@muminbook/server/requestOwner';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { z } from 'zod';
import type { AdminOperations } from '../types.js';

const invitationSchema = z.object({ email: z.email().min(1).max(255) });

export function createAdminInvitationHandlers(operations: AdminOperations) {
  return {
    list: catchErrors(async (_req, res) => {
      const invitations = await operations.listInvitations();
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
    }),
    invite: catchErrors(async (req, res) => {
      const { email } = invitationSchema.parse(req.body);
      await operations.inviteAccount(await getUserId(req), email.toLowerCase());
      res.status(CREATED).json({ message: 'Invitation sent' });
    }),
  };
}

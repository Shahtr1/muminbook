import { z } from 'zod';
import { OK } from '@muminbook/server/constants/http';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { emailSchema } from '../../auth/schemas/auth.schema.js';
import { clearAuthCookies } from '../../auth/cookies.js';
import { getLifecycleAccount } from '../services/account-lifecycle.service.js';
import {
  confirmBackupForRecovery,
  replacePrimaryEmail,
  requestBackupEmail,
  requestNewPrimaryEmail,
  startEmailRecovery,
  verifyBackupEmail,
} from '../services/account-recovery.service.js';
import {
  accountCodeSchema,
  confirmationPasswordSchema,
} from './account-lifecycle.controller.js';

const recoveryTicketSchema = z.string().max(1500);
const newAddressSchema = emailSchema.transform((value) => value.toLowerCase());

export const requestBackupEmailHandler = catchErrors(async (req, res) => {
  const { address, password } = confirmationPasswordSchema
    .extend({ address: newAddressSchema })
    .parse(req.body);
  await requestBackupEmail(
    await getLifecycleAccount(req.userId!, 'active'),
    address,
    password
  );
  res.status(OK).json({ message: 'Backup email code sent' });
});

export const verifyBackupEmailHandler = catchErrors(async (req, res) => {
  const { code } = accountCodeSchema.parse(req.body);
  await verifyBackupEmail(
    await getLifecycleAccount(req.userId!, 'active'),
    code
  );
  res.status(OK).json({ message: 'Backup email verified' });
});

export const startEmailRecoveryHandler = catchErrors(async (req, res) => {
  const { email } = z.object({ email: emailSchema }).parse(req.body);
  await startEmailRecovery(email);
  res.status(OK).json({
    message: 'If recovery is available, a code was sent to your backup email',
  });
});

export const verifyRecoveryCodeHandler = catchErrors(async (req, res) => {
  const { code, email } = accountCodeSchema
    .extend({ email: emailSchema })
    .parse(req.body);
  const ticket = await confirmBackupForRecovery(email, code);
  res.status(OK).set('Cache-Control', 'no-store').json({ ticket });
});

export const requestPrimaryEmailHandler = catchErrors(async (req, res) => {
  const { ticket, address } = z
    .object({ ticket: recoveryTicketSchema, address: newAddressSchema })
    .parse(req.body);
  await requestNewPrimaryEmail(ticket, address);
  res.status(OK).json({ message: 'New email code sent' });
});

export const verifyPrimaryEmailHandler = catchErrors(async (req, res) => {
  const { ticket, code } = accountCodeSchema
    .extend({ ticket: recoveryTicketSchema })
    .parse(req.body);
  await replacePrimaryEmail(ticket, code);
  clearAuthCookies(res)
    .clearCookie('deactivatedAccount')
    .status(OK)
    .json({ message: 'Primary email verified and updated' });
});

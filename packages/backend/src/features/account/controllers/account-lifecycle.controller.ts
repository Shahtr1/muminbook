import { z } from 'zod';
import { OK, UNAUTHORIZED } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { clearAuthCookies } from '../../auth/cookies.js';
import { verifyDeactivatedToken } from '../../auth/jwt.js';
import { requestAccountDeletion } from '../services/account-deletion.service.js';
import {
  deactivateAccount,
  getLifecycleAccount,
  reactivateAccount,
  requestLifecycleCode,
} from '../services/account-lifecycle.service.js';

export const accountCodeSchema = z.object({
  code: z.string().regex(/^[0-9]{6}$/),
});
export const confirmationPasswordSchema = z.object({
  password: z.string().min(6).max(255),
});

export async function getDeactivatedAccount(token: unknown) {
  const session = typeof token === 'string' && verifyDeactivatedToken(token);
  appAssert(session, UNAUTHORIZED, 'Sign in again to continue');
  const account = await getLifecycleAccount(session.userId, 'deactivated');
  appAssert(
    account.sessionVersion === session.sessionVersion,
    UNAUTHORIZED,
    'Sign in again to continue'
  );
  return account;
}

export const requestDeactivationHandler = catchErrors(async (req, res) => {
  const { password } = confirmationPasswordSchema.parse(req.body);
  const account = await getLifecycleAccount(req.userId!, 'active');
  await requestLifecycleCode(account, 'deactivate-account', password);
  res.status(OK).json({ message: 'Confirmation email sent' });
});

export const deactivateHandler = catchErrors(async (req, res) => {
  const { code } = accountCodeSchema.parse(req.body);
  const account = await getLifecycleAccount(req.userId!, 'active');
  await deactivateAccount(account, code);
  clearAuthCookies(res).status(OK).json({ message: 'Account deactivated' });
});

export const reactivateHandler = catchErrors(async (req, res) => {
  const account = await getDeactivatedAccount(req.cookies.deactivatedAccount);
  await reactivateAccount(account);
  res
    .clearCookie('deactivatedAccount')
    .status(OK)
    .json({ message: 'Account reactivated' });
});

export function requestDeletionCodeHandler(deactivated = false) {
  return catchErrors(async (req, res) => {
    const { password } = confirmationPasswordSchema.parse(req.body);
    const account = deactivated
      ? await getDeactivatedAccount(req.cookies.deactivatedAccount)
      : await getLifecycleAccount(req.userId!, 'active');
    await requestLifecycleCode(account, 'delete-account', password);
    res.status(OK).json({ message: 'Confirmation email sent' });
  });
}

export function confirmDeletionHandler(deactivated = false) {
  return catchErrors(async (req, res) => {
    const { code } = accountCodeSchema.parse(req.body);
    const account = deactivated
      ? await getDeactivatedAccount(req.cookies.deactivatedAccount)
      : await getLifecycleAccount(req.userId!, 'active');
    await requestAccountDeletion(account, code);
    clearAuthCookies(res)
      .clearCookie('deactivatedAccount')
      .status(OK)
      .json({ message: 'Permanent deletion requested' });
  });
}

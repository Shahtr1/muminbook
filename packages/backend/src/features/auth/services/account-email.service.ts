import {
  INTERNAL_SERVER_ERROR,
  TOO_MANY_REQUESTS,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  fiveMinutesAgo,
  oneHourFromNow,
  oneYearFromNow,
} from '@muminbook/core';
import type { UserDocument } from '../../account/models/user.model.js';
import { APP_ORIGIN } from '../../../constants/env.js';
import { sendMail } from '../../../utils/sendMail.js';
import {
  getPasswordResetTemplate,
  getVerifyEmailTemplate,
} from '../emailTemplates.js';
import VerificationCodeModel from '../models/verification-code.model.js';
import { issueVerificationToken } from '../verification-token.js';
import VerificationCodeType from '../verificationCodeType.js';

export async function sendAccountEmail(
  user: Pick<UserDocument, '_id' | 'email' | 'sessionVersion'>,
  type:
    VerificationCodeType.EmailVerification | VerificationCodeType.PasswordReset
) {
  const count = await VerificationCodeModel.countDocuments({
    userId: user._id,
    type,
    createdAt: { $gt: fiveMinutesAgo() },
  });
  appAssert(
    count < 1,
    TOO_MANY_REQUESTS,
    'Wait five minutes before requesting another email'
  );

  const isPasswordReset = type === VerificationCodeType.PasswordReset;
  const expiresAt = isPasswordReset ? oneHourFromNow() : oneYearFromNow();
  const token = await issueVerificationToken(
    user._id,
    type,
    expiresAt,
    isPasswordReset ? user.sessionVersion : undefined
  );
  const template = isPasswordReset
    ? getPasswordResetTemplate(
        `${APP_ORIGIN}/password/reset?code=${token}&exp=${expiresAt.getTime()}`
      )
    : getVerifyEmailTemplate(`${APP_ORIGIN}/email/verify/${token}`);
  const { data } = await sendMail({ to: user.email, ...template });
  appAssert(
    data?.id,
    INTERNAL_SERVER_ERROR,
    'The account email could not be sent'
  );
  return { emailId: data.id };
}

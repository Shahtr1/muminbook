import { SessionDocument } from '../account/models/session.model.js';
import { UserDocument } from '../account/models/user.model.js';
import jwt, { SignOptions, VerifyOptions } from 'jsonwebtoken';
import { JWT_REFRESH_SECRET, JWT_SECRET } from '../../constants/env.js';
import RoleType from './roleType.js';

export type RefreshTokenPayload = {
  sessionId: SessionDocument['_id'];
};

export type AccessTokenPayload = {
  userId: UserDocument['_id'];
  role: RoleType;
  sessionId: SessionDocument['_id'];
};

type DeactivatedToken = {
  userId: UserDocument['_id'];
  sessionVersion?: string;
};
const deactivatedAudience = 'deactivated-account';
type EmailRecoveryToken = DeactivatedToken & {
  backupEmail: string;
  nonce: string;
};
const emailRecoveryAudience = 'email-recovery';

export const signEmailRecoveryToken = (payload: EmailRecoveryToken) =>
  jwt.sign(payload, JWT_SECRET, {
    audience: emailRecoveryAudience,
    expiresIn: '15m',
  });

export const verifyEmailRecoveryToken = (token: string) =>
  verifyToken<EmailRecoveryToken>(token, {
    secret: JWT_SECRET,
    audience: emailRecoveryAudience,
  }).payload;

export const signDeactivatedToken = (payload: DeactivatedToken) =>
  jwt.sign(payload, JWT_SECRET, {
    audience: deactivatedAudience,
    expiresIn: '15m',
  });

export const verifyDeactivatedToken = (token: string) =>
  verifyToken<DeactivatedToken>(token, {
    secret: JWT_SECRET,
    audience: deactivatedAudience,
  }).payload;

type SignOptionsAndSecret = SignOptions & { secret: string };

const defaults: SignOptions = {
  audience: ['user'],
};

export const accessTokenSignOptions: SignOptionsAndSecret = {
  expiresIn: '120m',
  secret: JWT_SECRET,
};

export const refreshTokenSignOptions: SignOptionsAndSecret = {
  expiresIn: '30d',
  secret: JWT_REFRESH_SECRET,
};

export const signToken = (
  payload: AccessTokenPayload | RefreshTokenPayload,
  options?: SignOptionsAndSecret
) => {
  const { secret, ...signOpts } = options || accessTokenSignOptions;
  return jwt.sign(payload, secret, { ...defaults, ...signOpts });
};

export const verifyToken = <TPayload extends object = AccessTokenPayload>(
  token: string,
  options?: VerifyOptions & { secret: string }
) => {
  const { secret = JWT_SECRET, ...verifyOpts } = options || {};
  try {
    const payload = jwt.verify(token, secret, {
      ...defaults,
      ...verifyOpts,
    } as VerifyOptions) as TPayload;
    return { payload, error: null };
  } catch (error: any) {
    return { error: error.message, payload: null };
  }
};

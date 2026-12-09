import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { JWT_SECRET, NODE_ENV } from '../constants/env.js';
import { FORBIDDEN } from '../constants/http.js';

const secure = NODE_ENV === 'production';
const csrfCookie = secure ? '__Host-csrf' : 'csrf';
const secretPattern = /^[a-f0-9]{64}$/;
const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

function createCsrfToken(secret: string) {
  return createHmac('sha256', JWT_SECRET)
    .update('muminbook:csrf:')
    .update(secret)
    .digest();
}

function verifyCsrfToken(secret: unknown, token: string | undefined) {
  return (
    typeof secret === 'string' &&
    secretPattern.test(secret) &&
    token !== undefined &&
    secretPattern.test(token) &&
    timingSafeEqual(createCsrfToken(secret), Buffer.from(token, 'hex'))
  );
}

export const issueCsrfToken: RequestHandler = (req, res) => {
  // Only clients that can send the custom header can initialize the cookie.
  if (req.get('X-CSRF-Token') !== 'fetch') {
    res
      .status(FORBIDDEN)
      .json({ message: 'Missing CSRF token request header' });
    return;
  }

  let secret = req.cookies[csrfCookie];
  if (typeof secret !== 'string' || !secretPattern.test(secret)) {
    secret = randomBytes(32).toString('hex');
    res.cookie(csrfCookie, secret, {
      httpOnly: true,
      path: '/',
      sameSite: secure ? 'none' : 'strict',
      secure,
    });
  }

  res.set('Cache-Control', 'no-store');
  res.json({ csrfToken: createCsrfToken(secret).toString('hex') });
};

export const protectAgainstCsrf: RequestHandler = (req, res, next) => {
  const csrfSecret = secure ? req.cookies['__Host-csrf'] : req.cookies.csrf;
  if (
    safeMethods.has(req.method) ||
    verifyCsrfToken(csrfSecret, req.get('X-CSRF-Token'))
  ) {
    next();
    return;
  }

  res.status(FORBIDDEN).json({
    message: 'Missing or invalid CSRF token',
    errorCode: 'InvalidCsrfToken',
  });
};

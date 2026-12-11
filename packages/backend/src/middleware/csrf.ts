import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { JWT_SECRET, NODE_ENV } from '../constants/env.js';
import { FORBIDDEN } from '@muminbook/server/constants/http';

const secure = NODE_ENV === 'production';
const csrfCookie = secure ? '__Host-csrf' : 'csrf';
const hex256Pattern = /^[a-f0-9]{64}$/;
const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

function createCsrfToken(nonce: string) {
  return createHmac('sha256', JWT_SECRET)
    .update('muminbook:csrf:')
    .update(nonce)
    .digest();
}

function verifyCsrfToken(nonce: unknown, token: string | undefined) {
  return (
    typeof nonce === 'string' &&
    hex256Pattern.test(nonce) &&
    token !== undefined &&
    hex256Pattern.test(token) &&
    timingSafeEqual(createCsrfToken(nonce), Buffer.from(token, 'hex'))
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

  // The cookie carries a random browser identifier. The signing key stays on the server.
  let nonce = req.cookies[csrfCookie];
  if (typeof nonce !== 'string' || !hex256Pattern.test(nonce)) {
    nonce = randomBytes(32).toString('hex');
    res.cookie(csrfCookie, nonce, {
      httpOnly: true,
      path: '/',
      sameSite: secure ? 'none' : 'strict',
      secure,
    });
  }

  res.set('Cache-Control', 'no-store');
  res.json({ csrfToken: createCsrfToken(nonce).toString('hex') });
};

export const protectAgainstCsrf: RequestHandler = (req, res, next) => {
  const csrfNonce = secure ? req.cookies['__Host-csrf'] : req.cookies.csrf;
  if (
    safeMethods.has(req.method) ||
    verifyCsrfToken(csrfNonce, req.get('X-CSRF-Token'))
  ) {
    next();
    return;
  }

  res.status(FORBIDDEN).json({
    message: 'Missing or invalid CSRF token',
    errorCode: 'InvalidCsrfToken',
  });
};

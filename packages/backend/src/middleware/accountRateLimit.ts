import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

export function accountRateLimit(
  limit: number,
  windowMs: number,
  appliesTo: (request: Request) => boolean
) {
  return rateLimit({
    windowMs,
    limit,
    skip: (request) => !appliesTo(request),
    keyGenerator: (request) =>
      request.userId
        ? String(request.userId)
        : ipKeyGenerator(request.ip ?? ''),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many requests. Try again shortly.' },
  });
}

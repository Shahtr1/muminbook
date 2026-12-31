export const interactiveRateLimitOptions = {
  windowMs: 60_000,
  limit: 240,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many requests. Try again shortly.' },
} as const;

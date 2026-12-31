import type { AddressInfo } from 'node:net';
import express from 'express';
import { expect, it, vi } from 'vitest';
import { createHadithRouter } from '../routes/hadith.route.js';
import { getHadithLibraryState } from '../services/hadith-library.service.js';

vi.mock('@muminbook/server/interactiveRateLimit', async (importOriginal) => {
  const { interactiveRateLimitOptions } =
    await importOriginal<
      typeof import('@muminbook/server/interactiveRateLimit')
    >();
  return {
    interactiveRateLimitOptions: { ...interactiveRateLimitOptions, limit: 2 },
  };
});

vi.mock('../services/hadith-library.service.js', () => ({
  getHadithLibraryState: vi.fn().mockResolvedValue({ topics: [] }),
  getHadith: vi.fn(),
  listHadiths: vi.fn(),
}));

it('rejects requests over the Hadith route limit before calling the database service', async () => {
  const app = express();
  app.use('/books/hadith', createHadithRouter());
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const { port } = server.address() as AddressInfo;
    const url = `http://127.0.0.1:${port}/books/hadith/topics`;
    for (let index = 0; index < 2; index++) {
      const response = await fetch(url);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([]);
    }
    const rejected = await fetch(url);
    expect(rejected.status).toBe(429);
    expect(rejected.headers.get('Retry-After')).not.toBeNull();
    expect(await rejected.json()).toEqual({
      message: 'Too many requests. Try again shortly.',
    });
    expect(getHadithLibraryState).toHaveBeenCalledTimes(2);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

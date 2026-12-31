import type { AddressInfo } from 'node:net';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import express from 'express';
import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { createCitationRouter } from '../routes/citation.route.js';

vi.mock('@muminbook/server/interactiveRateLimit', async (importOriginal) => {
  const { interactiveRateLimitOptions } =
    await importOriginal<
      typeof import('@muminbook/server/interactiveRateLimit')
    >();
  return {
    interactiveRateLimitOptions: { ...interactiveRateLimitOptions, limit: 2 },
  };
});

it('limits citation requests before resolving passages', async () => {
  const resolvePassage = vi.fn(async () => ({
    citation: {
      address: {
        kind: 'ayah',
        source: 'indopak',
        edition: 'fixture',
        passage: '1',
      },
      label: 'Quran 1:1',
    },
    title: 'Quran',
    uuid: 1,
  }));
  const app = express();
  app.use(
    '/suhuf/citations',
    withRequestOwner(async () => new Types.ObjectId()),
    createCitationRouter({ resolvePassage, findBacklinks: async () => [] })
  );
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const { port } = server.address() as AddressInfo;
    const url = `http://127.0.0.1:${port}/suhuf/citations?source=indopak&uuid=1`;
    for (let index = 0; index < 2; index++) {
      const response = await fetch(url);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ uuid: 1 });
    }
    const response = await fetch(url);
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).not.toBeNull();
    expect(resolvePassage).toHaveBeenCalledTimes(2);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

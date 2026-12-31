import type { AddressInfo } from 'node:net';
import cookieParser from 'cookie-parser';
import express, { Router } from 'express';
import { expect, it, vi } from 'vitest';
import { registerRoutes } from '../app.routes.js';
import errorHandler from '../middleware/errorHandler.js';

it('mounts supplied routers and requires a session before accessing window routes', async () => {
  const auth = Router();
  auth.get('/fixture', (_request, response) => {
    response.json({ providedBy: 'test router' });
  });
  const windows = Router();
  const list = vi.fn((_request, response) => response.json([]));
  windows.get('/', list);
  const app = express();
  app.use(cookieParser());
  registerRoutes(app, {
    auth,
    user: Router(),
    admin: Router(),
    resources: Router(),
    windows,
    suhuf: Router(),
    suhufCitations: Router(),
    suhufAnnotations: Router(),
    hadith: Router(),
    loadProductLimits: (_request, _response, next) => next(),
  });
  app.use(errorHandler);

  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const { port } = server.address() as AddressInfo;
    const origin = `http://127.0.0.1:${port}`;
    const contribution = await fetch(`${origin}/auth/fixture`);
    expect(await contribution.json()).toEqual({ providedBy: 'test router' });
    const protectedReply = await fetch(`${origin}/windows`);
    expect(protectedReply.status).toBe(401);
    expect(list).not.toHaveBeenCalled();
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../../app.js';
import { APP_ORIGIN } from '../../constants/env.js';

vi.mock('@muminbook/explorer-server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@muminbook/explorer-server')>()),
  startTrashCleanup: vi.fn(),
}));

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Could not bind the test server');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('API security middleware', () => {
  it('requires both the CSRF cookie and matching token before a session write', async () => {
    const bootstrap = await fetch(`${baseUrl}/auth/csrf`, {
      headers: { Origin: APP_ORIGIN, 'X-CSRF-Token': 'fetch' },
    });
    expect(bootstrap.status).toBe(200);
    expect(bootstrap.headers.get('Cache-Control')).toBe('no-store');
    expect(bootstrap.headers.get('Access-Control-Allow-Origin')).toBe(
      APP_ORIGIN
    );
    const { csrfToken } = await bootstrap.json();
    const cookie = bootstrap.headers.getSetCookie()[0].split(';')[0];

    for (const headers of [
      { Cookie: cookie },
      { 'X-CSRF-Token': csrfToken },
      { Cookie: cookie, 'X-CSRF-Token': '0'.repeat(64) },
    ]) {
      const rejected = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: new Headers(headers as Record<string, string>),
      });
      expect(rejected.status).toBe(403);
      expect(rejected.headers.getSetCookie()).toEqual([]);
      expect(await rejected.json()).toMatchObject({
        errorCode: 'InvalidCsrfToken',
      });
    }

    const accepted = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookie, 'X-CSRF-Token': csrfToken },
    });
    expect(accepted.status).toBe(200);
  });

  it('serves health checks and blocks token initialization without the header', async () => {
    const health = await fetch(baseUrl);
    expect(health.status).toBe(200);

    const bootstrap = await fetch(`${baseUrl}/auth/csrf`);
    expect(bootstrap.status).toBe(403);
    expect(bootstrap.headers.getSetCookie()).toEqual([]);
  });

  it.each(['/auth/email/reverify', '/auth/password/forgot'])(
    'validates a request with no body at %s',
    async (route) => {
      const bootstrap = await fetch(`${baseUrl}/auth/csrf`, {
        headers: { Origin: APP_ORIGIN, 'X-CSRF-Token': 'fetch' },
      });
      const { csrfToken } = await bootstrap.json();
      const cookie = bootstrap.headers.getSetCookie()[0].split(';')[0];

      const response = await fetch(`${baseUrl}${route}`, {
        method: 'POST',
        headers: { Cookie: cookie, 'X-CSRF-Token': csrfToken },
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toHaveProperty('errors');
    }
  );

  it('applies the rate limit to window requests before authentication', async () => {
    const response = await fetch(`${baseUrl}/windows`);
    expect(response.status).toBe(401);
    expect(response.headers.get('RateLimit-Policy')).toContain('q=600; w=60');
    expect(response.headers.get('RateLimit')).toMatch(/; r=\d+; t=\d+/);
  });
});

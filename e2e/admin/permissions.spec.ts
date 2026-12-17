import { expect, test } from '@playwright/test';

test('the host authorizes and protects the registered Admin routes', async ({
  request,
  playwright,
}) => {
  const url = 'http://localhost:4005/admin/users?role=user';
  const anonymous = await playwright.request.newContext({
    storageState: { cookies: [], origins: [] },
  });
  try {
    const denied = await anonymous.get(url);
    expect(denied.status()).toBe(401);
    expect(denied.headers()['cache-control']).toBe('private, no-store');
    const performanceDenied = await anonymous.get(
      'http://localhost:4005/admin/superboard/performance'
    );
    expect(performanceDenied.status()).toBe(401);
    expect(performanceDenied.headers()['cache-control']).toBe(
      'private, no-store'
    );

    const analyticsUrl = 'http://localhost:4005/admin/superboard/analytics';
    expect((await anonymous.get(analyticsUrl)).status()).toBe(401);
    const analytics = await request.get(analyticsUrl);
    expect(analytics.status()).toBe(200);
    expect(analytics.headers()['cache-control']).toBe('private, no-store');
    expect(await analytics.json()).toMatchObject({
      accounts: expect.objectContaining({ total: expect.any(Number) }),
      registrations: expect.any(Array),
      appUsage: {
        explorer: expect.any(Number),
        sada: expect.any(Number),
        suhuf: expect.any(Number),
      },
    });

    const allowed = await request.get(url);
    expect(allowed.ok()).toBe(true);
    expect(allowed.headers()['cache-control']).toBe('private, no-store');
    expect(await allowed.json()).toMatchObject({
      users: expect.any(Array),
      page: 1,
      hasNextPage: expect.any(Boolean),
    });

    const invalid = await request.get(
      'http://localhost:4005/admin/users?page=0'
    );
    expect(invalid.status()).toBe(400);
  } finally {
    await anonymous.dispose();
  }
});

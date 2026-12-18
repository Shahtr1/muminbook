import { expect, test } from '@playwright/test';

const canonicalOrigin = 'https://muminbook.com';
const apiOrigin = new URL(
  process.env.SEO_TEST_API_URL ?? 'http://localhost:4004'
).origin;
const publicPaths = [
  '/login',
  '/register',
  '/password/forgot',
  '/privacy-policy',
  '/terms',
];

test('the sitemap lists only canonical public pages with searchable metadata', async ({
  request,
}) => {
  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBeTruthy();
  expect(robots.headers()['content-type']).toContain('text/plain');
  expect(await robots.text()).toContain(
    `Sitemap: ${canonicalOrigin}/sitemap.xml`
  );

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  expect(sitemap.headers()['content-type']).toMatch(/\bxml\b/);
  expect((await sitemap.text()).match(/<loc>[^<]+<\/loc>/g)).toEqual(
    publicPaths.map((path) => `<loc>${canonicalOrigin}${path}</loc>`)
  );

  for (const path of publicPaths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html).toContain(
      `<link rel="canonical" href="${canonicalOrigin}${path}"`
    );
    expect(html).toContain('name="description"');
    expect(html).not.toContain('content="noindex"');
  }
});

test('the root exposes the same sign-in search and sharing metadata', async ({
  request,
}) => {
  const response = await request.get('/?source=search');
  expect(response.status()).toBe(200);
  expect(new URL(response.url()).pathname).toBe('/');
  const html = await response.text();
  expect(html).toContain('<title>Muminbook – Log in or sign up</title>');
  expect(html).toContain(
    'Muminbook helps you connect, learn and grow in faith.'
  );
  expect(html).toContain(`rel="canonical" href="${canonicalOrigin}/login"`);
  expect(html).toContain('property="og:site_name" content="Muminbook"');
  expect(html).toContain('content="summary_large_image"');
  const favicon = await request.get('/icons/muminbook.png');
  expect(favicon).toBeOK();
  expect(favicon.headers()['content-type']).toContain('image/png');
  const socialImage = await request.get('/images/social/muminbook.jpg');
  expect(socialImage).toBeOK();
  expect(socialImage.headers()['content-type']).toContain('image/jpeg');
});

test('private, token-bearing, and unknown paths are excluded before JavaScript runs', async ({
  request,
}) => {
  for (const path of [
    '/dashboard',
    '/library/books',
    '/profile',
    '/admin/users',
    '/password/reset?code=example',
    '/email/verify/example',
    '/unrecognized-path',
  ]) {
    const response = await request.get(path);
    const html = await response.text();
    expect(html, path).toContain('<meta name="robots" content="noindex"');
    expect(html, path).not.toContain('rel="canonical"');
    expect(html, path).not.toContain('code=example');
  }
});

test('invitation parameters never enter the search or sharing metadata', async ({
  request,
}) => {
  const response = await request.get('/register?invite=dummy-invitation-token');
  const html = await response.text();
  expect(html).not.toContain('dummy-invitation-token');
  expect(html).toContain(`href="${canonicalOrigin}/register"`);
  expect(html).toContain(
    `property="og:url" content="${canonicalOrigin}/register"`
  );
  expect(html).toContain('name="referrer" content="no-referrer"');
});

test('signed-out visitors reach the existing sign-in screen and its public links', async ({
  page,
}) => {
  await page.route(`${apiOrigin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/auth/csrf') {
      return route.fulfill({ json: { csrfToken: 'test-csrf-token' } });
    }
    return route.fulfill({
      status: 401,
      json: {
        errorCode:
          path === '/user' ? 'InvalidAccessToken' : 'InvalidRefreshToken',
      },
    });
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page).toHaveTitle('Muminbook – Log in or sign up');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(
    page.getByText('Muminbook helps you connect, learn and grow in faith.')
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Forgot password?' })
  ).toHaveAttribute('href', '/password/forgot');

  await page.getByRole('link', { name: 'Create new account' }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(
    page.getByRole('link', { name: 'Privacy Policy' })
  ).toHaveAttribute('href', '/privacy-policy');
  await expect(
    page.getByRole('link', { name: 'Terms & Acceptable Use' })
  ).toHaveAttribute('href', '/terms');
});

test('signed-in visitors still land on their dashboard from the root', async ({
  page,
}) => {
  await page.route(`${apiOrigin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      json:
        path === '/user'
          ? { _id: 'reader', email: 'reader@example.test', roles: ['user'] }
          : [],
    });
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page).toHaveTitle('Dashboard');
});

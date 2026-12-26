import { expect, test, type Page } from '@playwright/test';

const apiOrigin = 'http://localhost:4005';
const account = { _id: 'reader', name: 'Reader', email: 'reader@example.test' };

async function mockSettings(page: Page, wakeUpEnabled: boolean) {
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled } })
  );
}

async function mockAccount(page: Page) {
  const replies: Record<string, unknown> = {
    '/user': account,
    '/windows': [],
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    '/resources/overview': { pinned: [], quickAccess: [] },
    '/books': [],
    '/auth/csrf': { csrfToken: 'test-token' },
  };

  await page.route(`${apiOrigin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return Object.hasOwn(replies, path)
      ? route.fulfill({ json: replies[path] })
      : route.fallback();
  });
}

async function enterCredentials(page: Page) {
  await page.getByPlaceholder('Email address').fill(account.email);
  await page.getByPlaceholder('Password').fill('test-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

async function expectSingleLine(line: ReturnType<Page['getByText']>) {
  await expect(line).toBeVisible();
  expect(
    await line.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return (
        range.getClientRects().length === 1 &&
        element.scrollWidth <= element.clientWidth
      );
    })
  ).toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T12:00:00Z') });
});

for (const mode of ['light', 'dark'] as const) {
  test(`sign-in waits for the backend in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await mockSettings(page, true);
    await mockAccount(page);

    const ready = Promise.withResolvers<void>();
    let probes = 0;
    await page.route(`${apiOrigin}/`, async (route) => {
      probes += 1;
      await ready.promise;
      await route.fulfill({ json: { status: 'healthy' } });
    });
    let signIns = 0;
    await page.route(`${apiOrigin}/auth/login`, (route) => {
      signIns += 1;
      return route.fulfill({ json: account });
    });

    await page.goto('/login');
    await expect.poll(() => probes).toBe(1);
    await enterCredentials(page);
    await expect(
      page.locator('button').filter({ hasText: /^Sign in$/ })
    ).toBeDisabled();
    await page.clock.fastForward(3200);

    const connecting = page.getByText('Still connecting to Muminbook…');
    await expect(connecting).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByPlaceholder('Email address')).toHaveValue(
      account.email
    );
    await page.getByText('Why the wait?').click();
    await expect(
      page.getByText('Free hosting can take a minute to start.')
    ).toBeInViewport();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath('sign-in-wait.png') });
    await page.getByPlaceholder('Password').press('Enter');
    expect(signIns).toBe(0);
    expect(probes).toBe(1);

    ready.resolve();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 10_000 });
    await expect(connecting).toHaveCount(0);
    expect(signIns).toBe(1);
  });
}

for (const wakeUpEnabled of [true, false]) {
  test(`slow sign-in uses the existing loader with the switch ${wakeUpEnabled ? 'on' : 'off'}`, async ({
    page,
  }) => {
    await mockSettings(page, wakeUpEnabled);
    await mockAccount(page);
    let probes = 0;
    await page.route(`${apiOrigin}/`, (route) => {
      probes += 1;
      return route.fulfill({ json: { status: 'healthy' } });
    });
    const release = Promise.withResolvers<void>();
    await page.route(`${apiOrigin}/auth/login`, async (route) => {
      await release.promise;
      await route.fulfill({ json: account });
    });

    await page.goto('/login');
    const request = page.waitForRequest(`${apiOrigin}/auth/login`);
    await enterCredentials(page);
    await request;
    await page.clock.fastForward(3200);
    await expect(
      page.locator('button').filter({ hasText: /^Sign in$/ })
    ).toBeDisabled();
    await expect(page.getByText('Still signing you in…')).toHaveCount(0);
    await expect(page.getByText('Why the wait?')).toHaveCount(0);
    expect(probes).toBe(wakeUpEnabled ? 1 : 0);

    release.resolve();
    await expect(page).toHaveURL(/\/dashboard$/);
  });
}

test('slow files on a healthy backend keep the existing loader', async ({
  page,
}) => {
  await mockSettings(page, true);
  await mockAccount(page);
  await page.route(`${apiOrigin}/`, (route) =>
    route.fulfill({ json: { status: 'healthy' } })
  );
  const release = Promise.withResolvers<void>();
  await page.route(`${apiOrigin}/resources?path=my-files`, async (route) => {
    await release.promise;
    await route.fulfill({ json: [] });
  });

  await page.goto('/library/books');
  await expect(page.getByTestId('explorer-list')).toBeVisible();
  const filesRequest = page.waitForRequest(
    `${apiOrigin}/resources?path=my-files`
  );
  await page.getByRole('link', { name: 'My Files', exact: true }).click();
  await filesRequest;
  await page.clock.fastForward(3200);
  const loader = page
    .getByRole('img', { name: 'Muminbook Logo', exact: true })
    .and(page.locator('img:not(header img)'));
  await expect(loader).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Still waiting for a response…')).toHaveCount(0);
  release.resolve();
  await expect(loader).toHaveCount(0);
});

test('offline session uses the existing error screen', async ({ page }) => {
  await mockSettings(page, true);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'onLine', { get: () => false });
  });
  await page.route(`${apiOrigin}/user`, (route) =>
    route.abort('internetdisconnected')
  );

  await page.goto('/dashboard');
  await expect(page.getByText('Oops! Something went wrong.')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Refresh Page' })
  ).toBeVisible();
  await expect(page.getByText('Still connecting to Muminbook…')).toHaveCount(0);
});

test('Render startup timeout uses the existing error screen', async ({
  page,
}) => {
  await mockSettings(page, true);
  await page.route(`${apiOrigin}/`, (route) => route.fulfill({ status: 503 }));

  const probe = page.waitForRequest(`${apiOrigin}/`);
  await page.goto('/dashboard');
  await probe;
  await page.clock.fastForward(3200);
  const waiting = page.getByText('Still connecting to Muminbook…');
  await expect(waiting).toBeVisible();
  await page.clock.fastForward(90_000);
  await expect(waiting).toHaveCount(0);
  await expect(page.getByText('Oops! Something went wrong.')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Refresh Page' })
  ).toBeVisible();
});

test('one feature tip at a time cycles automatically without controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mockSettings(page, true);
  await mockAccount(page);
  await page.route(`${apiOrigin}/`, (route) => route.fulfill({ status: 503 }));

  await page.goto('/login');
  await enterCredentials(page);
  await page.clock.fastForward(3200);

  const tip = page.getByRole('group', { name: 'Muminbook feature tip' });
  await expect(tip).toHaveText('Compare translations in Suhuf.');
  await page.clock.fastForward(5000);
  await expect(tip).toHaveText('Find books by title or author.');
  await page.clock.fastForward(5000);
  await expect(tip).toHaveText('Organize your study files in folders.');
  await page.clock.fastForward(5000);
  await expect(tip).toHaveText('Compare translations in Suhuf.');
  await expect(tip.getByRole('button')).toHaveCount(0);
});

for (const mode of ['light', 'dark'] as const) {
  test(`requires the backend to finish connecting on an open page in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    if (testInfo.project.name === 'mobile') {
      await page.setViewportSize({ width: 320, height: 720 });
    }
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await mockSettings(page, true);
    await mockAccount(page);
    const ready = Promise.withResolvers<void>();
    let probes = 0;
    await page.route(`${apiOrigin}/`, async (route) => {
      probes += 1;
      if (probes === 2) {
        await route.fulfill({
          status: 503,
          contentType: 'text/html',
          body: '<h1>Starting</h1>',
        });
        return;
      }
      if (probes > 2) await ready.promise;
      await route.fulfill({ json: { status: 'healthy' } });
    });
    await page.route(`${apiOrigin}/resources?path=my-files`, (route) =>
      route.fulfill({
        json: [
          {
            _id: 'study',
            name: 'Study notes',
            type: 'folder',
            path: 'my-files/Study notes',
            empty: true,
          },
        ],
      })
    );

    await page.goto('/library/books');
    const library = page.getByRole('navigation', { name: 'Library views' });
    await expect(page.getByTestId('explorer-list')).toBeVisible();
    await page.clock.fastForward(15 * 60_000);
    await library.getByRole('link', { name: 'My Files' }).click();
    // Window polling can also trigger the health probe after this idle period.
    await expect.poll(() => probes).toBeGreaterThanOrEqual(2);
    await page.clock.fastForward(3200);

    const dialog = page.getByRole('dialog', {
      name: 'Still connecting to Muminbook…',
    });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole('button', { name: /close/i })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.mouse.click(16, 16);
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/library\/my-files$/);
    await expect(page.getByRole('banner')).toHaveCount(0);
    await expectSingleLine(dialog.getByText('Still connecting to Muminbook…'));
    await expectSingleLine(dialog.getByText('Compare translations in Suhuf.'));
    await expect(dialog.getByRole('button')).toHaveCount(0);
    await dialog.getByText('Why the wait?').click();
    await expectSingleLine(
      dialog.getByText('Free hosting can take a minute to start.')
    );
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: testInfo.outputPath('library-wait-modal.png'),
    });

    ready.resolve();
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Toggle sidebar' })
    ).toBeVisible();
    await expect(
      page.getByTestId('folder-item').getByText('Study notes', { exact: true })
    ).toBeVisible();
  });
}

test('Android prayer times open while the API is starting', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.assign(window, {
      CapacitorCustomPlatform: { name: 'android' },
      Capacitor: {
        PluginHeaders: [
          {
            name: 'MuminbookPrayers',
            methods: [
              'getState',
              'stopPreview',
              'removeListener',
              'addListener',
            ].map((name) => ({
              name,
              rtype: name === 'addListener' ? 'callback' : 'promise',
            })),
          },
        ],
        nativePromise: async (_plugin: string, method: string) =>
          method === 'getState'
            ? {
                settings: {
                  reminderModes: {},
                  location: { label: 'Delhi', zone: 'Asia/Kolkata' },
                },
                sounds: [],
                times: {},
                scheduleAvailable: false,
              }
            : undefined,
        nativeCallback: async () => 'fixture-listener',
      },
    });
  });
  await mockSettings(page, true);
  await mockAccount(page);
  const probe = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  await page.route(`${apiOrigin}/`, async (route) => {
    probe.resolve();
    await release.promise;
    await route.fulfill({ json: { status: 'healthy' } });
  });

  await page.goto('/dashboard');
  await probe.promise;
  await page.clock.fastForward(3200);
  await expect(page.getByText('Still connecting to Muminbook…')).toBeVisible();
  const quickAccess = page.getByRole('navigation', {
    name: 'Available offline',
  });
  await expect(
    quickAccess.getByRole('link', { name: 'Sada downloads' })
  ).toBeVisible();
  await quickAccess
    .getByRole('link', { name: 'Adhan time', exact: true })
    .click();
  await expect(page).toHaveURL(/\/prayers$/);
  await expect(
    page.getByRole('button', { name: 'Prayer settings' })
  ).toBeVisible();
  await expect(page.getByText('Still connecting to Muminbook…')).toHaveCount(0);
  release.resolve();
});

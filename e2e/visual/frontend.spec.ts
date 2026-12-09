import { expect, test, type Page } from '@playwright/test';

const date = '2026-12-08T12:00:00Z';

async function mockAccount(page: Page, fixtures: Record<string, unknown>) {
  const responses: Record<string, unknown> = {
    '/user': { _id: 'reader', name: 'Reader', email: 'reader@example.test' },
    '/windows': [],
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    ...fixtures,
  };
  await page.route('http://localhost:4005/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    return Object.hasOwn(responses, path)
      ? route.fulfill({ json: responses[path] })
      : route.fallback();
  });
}

async function screenshot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(name);
}

for (const mode of ['light', 'dark'] as const) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date(date));
      await page.addInitScript((mode) => {
        localStorage.setItem('chakra-ui-color-mode', mode);
      }, mode);
      await page.emulateMedia({ colorScheme: mode });
    });

    test('sign-in and API error', async ({ page }) => {
      await page.route('http://localhost:4005/auth/login', (route) =>
        route.fulfill({ status: 401, json: { message: 'Invalid credentials' } })
      );
      await page.goto('/login');
      const signIn = page.getByRole('button', { name: 'Sign in' });
      await expect(signIn).toBeDisabled();
      await screenshot(page, `login-${mode}.png`);
      await page.getByPlaceholder('Email address').fill('reader@example.test');
      await page.getByPlaceholder('Password').fill('TestPassword123');
      await signIn.click();
      await expect(page.getByText('Invalid email or password')).toBeVisible();
      await screenshot(page, `login-error-${mode}.png`);
    });

    test('register', async ({ page }) => {
      await page.goto('/register');
      await expect(page.getByPlaceholder('Email address')).toBeVisible();
      await screenshot(page, `register-${mode}.png`);
    });

    test('toast notifications fit short messages and wrap long messages', async ({
      page,
    }) => {
      const longMessage = 'Could not delete the window. '.repeat(12).trim();
      await mockAccount(page, {
        '/windows': [
          {
            _id: 'window',
            type: 'Suhuf',
            typeId: { _id: 'suhuf', title: 'Test window' },
          },
        ],
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/readings': [],
      });
      let deleted = false;
      await page.route('http://localhost:4005/windows/window', (route) =>
        deleted
          ? route.fulfill({ json: { message: 'Window deleted' } })
          : route.fulfill({ status: 500, json: { message: longMessage } })
      );
      await page.goto('/library/books');

      const deleteButton = page.getByRole('button', { name: 'Delete window' });
      await deleteButton.click();
      await page.getByRole('button', { name: 'Yes', exact: true }).click();

      const error = page.getByRole('status', {
        name: longMessage,
        exact: true,
      });
      await expect(error).toContainText(longMessage);
      await expect(error).toBeInViewport({ ratio: 1 });
      const errorBox = (await error.boundingBox())!;
      expect(errorBox.width).toBeLessThanOrEqual(448);
      await error.getByRole('button', { name: 'Close', exact: true }).click();

      deleted = true;
      await deleteButton.click();
      await page.getByRole('button', { name: 'Yes', exact: true }).click();
      const success = page.getByRole('status', {
        name: 'Window deleted',
        exact: true,
      });
      await expect(success).toBeInViewport({ ratio: 1 });
      const successBox = (await success.boundingBox())!;
      expect(successBox.width).toBeLessThan(240);
      expect(successBox.height).toBeLessThan(errorBox.height);
    });

    test('bottom window tab actions and rename field fill the tab height', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/readings': [],
      });
      let title = 'Test window';
      await page.route('http://localhost:4005/windows', (route) =>
        route.fulfill({
          json: [
            { _id: 'window', type: 'Suhuf', typeId: { _id: 'suhuf', title } },
          ],
        })
      );
      await page.route('http://localhost:4005/suhuf/suhuf/rename', (route) => {
        title = route.request().postDataJSON().title;
        return route.fulfill({ json: { title } });
      });
      await page.goto('/library/books');

      const rename = page.getByRole('button', { name: 'Rename window' });
      const remove = page.getByRole('button', { name: 'Delete window' });
      const open = page.getByRole('button', {
        name: 'Test window',
        exact: true,
      });
      for (const action of [open, rename, remove]) {
        await expect(action).toHaveCSS('cursor', 'pointer');
        await expect(action).toHaveCSS('height', '24px');
        await expect(action).toHaveCSS('padding-block-start', '0px');
        await expect(action).toHaveCSS('padding-block-end', '0px');
      }
      if ((page.viewportSize()?.width ?? 0) >= 480) {
        const iconColor = await rename.evaluate(
          (button) => getComputedStyle(button).color
        );
        await rename.hover();
        await expect(rename).toHaveCSS('color', iconColor);
      }
      await rename.click();

      const input = page.getByRole('textbox', { name: 'Window title' });
      const confirm = page.getByRole('button', { name: 'Confirm rename' });
      const cancel = page.getByRole('button', { name: 'Cancel rename' });
      await expect(input).toBeFocused();
      await expect(input).toHaveCSS('height', '24px');
      await expect(input).toHaveCSS('padding-block-start', '0px');
      await expect(input).toHaveCSS('padding-block-end', '0px');
      await expect(input).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(26, 32, 44)' : 'rgb(255, 255, 255)'
      );
      for (const action of [confirm, cancel]) {
        await expect(action).toHaveCSS('cursor', 'pointer');
        await expect(action).toHaveCSS('height', '24px');
        await expect(action).toHaveCSS('padding-block-start', '0px');
        await expect(action).toHaveCSS('padding-block-end', '0px');
      }

      await input.fill('Renamed window');
      await confirm.click({ position: { x: 14, y: 2 } });
      const renamed = page.getByRole('button', {
        name: 'Renamed window',
        exact: true,
      });
      await expect(renamed).toBeVisible();
      await rename.click();
      await input.fill('Discard changes');
      await cancel.click();
      await expect(renamed).toBeVisible();
    });

    test('password visibility buttons have space beside long values', async ({
      page,
    }) => {
      const value = 'LongPassword123'.repeat(6);
      const forms = [
        { path: '/login', fields: ['Password'] },
        { path: '/register', fields: ['New password', 'Confirm password'] },
        {
          path: `/password/reset?code=test&exp=${Date.parse(date) + 60_000}`,
          fields: ['New Password'],
        },
      ];

      for (const { path, fields } of forms) {
        await page.goto(path);
        for (const placeholder of fields) {
          const input = page.getByPlaceholder(placeholder, { exact: true });
          await input.fill(value);
          const group = input.locator('..');
          const show = group.getByRole('button', { name: 'Show password' });
          await expect(input).toHaveCSS('padding-inline-end', '40px');
          await expect(show).toHaveCSS('width', '40px');
          await show.press('Space');
          await expect(input).toHaveAttribute('type', 'text');
          await group.getByRole('button', { name: 'Hide password' }).click();
          await expect(input).toHaveAttribute('type', 'password');
          await expect(input).toHaveValue(value);
        }
      }
    });

    test('dashboard', async ({ page, context }) => {
      await mockAccount(page, {});
      await context.grantPermissions(['geolocation']);
      await context.setGeolocation({ latitude: 51.51, longitude: -0.13 });
      await page.route('https://api.aladhan.com/v1/**', (route) => {
        const path = new URL(route.request().url()).pathname;
        const data = path.includes('/gToH')
          ? {
              hijri: {
                day: '28',
                month: { en: 'Jumada al-Thani' },
                year: '1448',
              },
            }
          : path.includes('/qibla')
            ? { direction: 119 }
            : {
                timings: {
                  Fajr: '06:12',
                  Sunrise: '07:54',
                  Dhuhr: '11:54',
                  Asr: '13:39',
                  Sunset: '15:53',
                  Maghrib: '15:53',
                  Isha: '17:35',
                },
              };
        return route.fulfill({ json: { data } });
      });
      await page.route('https://api.alquran.cloud/v1/**', (route) =>
        route.fulfill({
          json: {
            data: {
              text: 'In the name of Allah, the Most Gracious, the Most Merciful.',
              surah: { englishName: 'Al-Fatihah' },
              numberInSurah: 1,
            },
          },
        })
      );
      await page.goto('/dashboard');
      await expect(page.getByText('Sunrise 07:54')).toBeVisible();
      await screenshot(page, `dashboard-${mode}.png`);
    });

    test('navbar dropdowns open without changing the current route', async ({
      page,
    }) => {
      await mockAccount(page, {
        '/user': {
          _id: 'reader',
          firstname: 'Test',
          lastname: 'Reader',
          roles: ['admin'],
        },
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/readings': [],
      });
      await page.goto('/library/books');

      await page.getByRole('button', { name: 'Notifications' }).click();
      const notifications = page.getByRole('menu', { name: 'Notifications' });
      await expect(notifications.getByRole('menuitem')).toHaveCount(5);
      await expect(notifications).toBeInViewport({ ratio: 1 });
      await expect(page).toHaveURL('/library/books');
      await page.keyboard.press('Escape');
      await expect(notifications).toBeHidden();

      const me = page.getByRole('button', { name: 'Me', exact: true });
      await me.press('Enter');
      const account = page.getByRole('menu', { name: 'Me', exact: true });
      await expect(account.getByText('Test Reader')).toBeVisible();
      await expect(page).toHaveURL('/library/books');
      await expect(
        account.getByRole('menuitem', { name: 'Logout' })
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(account).toBeHidden();
      await me.click();
      await account.getByRole('menuitem', { name: 'Admin' }).click();
      await expect(page).toHaveURL('/admin/superboard');
    });

    test('Library Books and Trash', async ({ page }) => {
      await mockAccount(page, {
        '/resources/overview': { pinned: [], quickAccess: [] },
        '/resources': [],
        '/readings': [
          {
            _id: 'quran',
            uuid: 'uthmani',
            label: 'The Quran',
            image: 'quran-cover.jpg',
            createdAt: '2026-01-01T00:00:00Z',
          },
        ],
        '/resources/trash': [],
      });
      await page.goto('/library/books');
      await expect(page.getByTestId('explorer-reading-book')).toBeVisible();
      await screenshot(page, `explorer-${mode}.png`);
      await page.goto('/library/trash');
      await expect(
        page.getByText('Trash', { exact: true }).first()
      ).toBeVisible();
      await screenshot(page, `trash-${mode}.png`);
    });

    test('Suhuf Quran and translation', async ({ page }) => {
      const panels = [
        {
          active: true,
          direction: 'left',
          fileType: 'reading',
          source: 'uthmani',
        },
        {
          active: false,
          direction: 'right',
          fileType: 'reading',
          source: 'sahih',
        },
      ];
      function reading(text: string) {
        return {
          data: [
            {
              _id: '1',
              uuid: 1,
              surahId: 'surah',
              surahStart: true,
              ayahNumber: 1,
              content: { text },
            },
          ],
          hasNext: false,
        };
      }
      await mockAccount(page, {
        '/suhuf/reading-test': {
          _id: 'reading-test',
          title: 'Reading test',
          createdAt: '2026-11-28T12:00:00Z',
          config: { layout: { isSplit: true, splitRatio: [50, 50] }, panels },
        },
        '/readings': [
          { uuid: 'uthmani', label: 'The Quran' },
          { uuid: 'sahih', label: 'Translation' },
        ],
        '/readings/quran-structure': {},
        '/readings/uthmani': reading('ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ'),
        '/readings/sahih': reading(
          'All praise is for Allah, Lord of all worlds.'
        ),
        '/surahs': [{ _id: 'surah', name: 'Al-Fatihah' }],
        '/juz': [],
      });
      await page.goto('/suhuf/reading-test');
      const search = page.getByPlaceholder('Search', { exact: true });
      await expect(search).toHaveCSS('border-top-width', '1px');
      await expect(search).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
      );
      await expect(
        page.getByRole('region', { name: 'Reading text' }).first()
      ).toContainText('ٱلْحَمْدُ');
      if ((page.viewportSize()?.width ?? 0) >= 480) {
        await expect(
          page.getByText('All praise is for Allah, Lord of all worlds.')
        ).toBeVisible();
      }
      await screenshot(page, `suhuf-${mode}.png`);

      if ((page.viewportSize()?.width ?? 0) >= 480) {
        const notifications = page.getByText('Notifications', { exact: true });
        await notifications.hover();
        await expect(notifications.locator('..')).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await notifications.click();
        const menu = page
          .getByRole('menu')
          .filter({ hasText: 'Notification 1' });
        await expect(menu).toHaveCSS(
          'background-color',
          mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
        );
        const notification = menu.getByRole('menuitem', {
          name: 'Notification 2',
        });
        await notification.hover();
        await expect(notification).toHaveCSS(
          'background-color',
          mode === 'dark' ? 'rgb(59, 59, 59)' : 'rgb(215, 214, 214)'
        );
        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
      }

      await page.getByRole('button', { name: 'Suhuf options' }).click();
      const options = page.getByRole('dialog', { name: 'Suhuf options' });
      await expect(options).toHaveCSS('width', '200px');
      await expect(options).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
      );
      await expect(
        options.getByText('Reading test', { exact: true })
      ).toBeVisible();
      await expect(
        options.getByText('11/28/2026', { exact: true })
      ).toBeVisible();
      await expect(
        options.getByRole('button', { name: 'Add new Suhuf' })
      ).toBeVisible();
      const rename = options.getByRole('button', { name: 'Rename Suhuf' });
      await expect(rename).toHaveCSS('cursor', 'pointer');
      await rename.click();
      const titleInput = options.getByRole('textbox', { name: 'Suhuf title' });
      await expect(titleInput).toBeFocused();
      await expect(titleInput).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(31, 31, 31)' : 'rgb(255, 255, 255)'
      );
      await expect(
        options.getByRole('button', { name: 'Confirm rename' })
      ).toHaveCSS('cursor', 'pointer');
      const cancel = options.getByRole('button', { name: 'Cancel rename' });
      await expect(cancel).toHaveCSS('cursor', 'pointer');
      await cancel.click();
      await expect(
        options.getByText('Reading test', { exact: true })
      ).toBeVisible();
    });

    test('Family Tree', async ({ page }) => {
      await mockAccount(page, {
        '/family-tree': [
          {
            _id: 'adam',
            uuid: 'adam',
            islamicName: 'Adam',
            arabicName: 'آدم',
            parents: [],
            lineages: [],
          },
          {
            _id: 'idris',
            uuid: 'idris',
            islamicName: 'Idris',
            arabicName: 'إدريس',
            parents: ['adam'],
            lineages: [],
          },
        ],
      });
      await page.goto('/features/family-tree');
      await expect(page.getByText('Idris', { exact: true })).toBeVisible();
      await screenshot(page, `family-tree-${mode}.png`);
    });

    test('Family Tree opening zoom starts promptly and centers Muhammad', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mockAccount(page, {
        '/family-tree': [
          {
            _id: 'adam',
            uuid: 'adam',
            islamicName: 'Adam',
            parents: [],
            lineages: [],
          },
          {
            _id: 'muhammad',
            uuid: 'muhammad',
            islamicName: 'Muhammad',
            parents: [],
            lineages: [],
          },
        ],
      });

      const frames: { time: number; zoom: number }[] = [];
      await page.exposeFunction(
        'recordTreeZoom',
        (time: number, zoom: number) => {
          if (frames.at(-1)?.zoom !== zoom) frames.push({ time, zoom });
        }
      );
      await page.addInitScript(() => {
        const instrumentedWindow = window as Window & {
          recordTreeZoom: (time: number, zoom: number) => void;
        };
        const observer = new MutationObserver(() => {
          const viewport = document.querySelector('.react-flow__viewport');
          if (!viewport) return;
          const transform = new DOMMatrix(getComputedStyle(viewport).transform);
          instrumentedWindow.recordTreeZoom(performance.now(), transform.a);
        });
        observer.observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['style'],
        });
      });

      await page.goto('/features/family-tree');
      await expect.poll(() => frames.at(-1)?.zoom).toBe(1.2);

      const overviewIndex = frames.findIndex(({ zoom }) => zoom < 0.9);
      expect(overviewIndex).toBeGreaterThanOrEqual(0);
      const overview = frames[overviewIndex];
      const transition = frames.slice(overviewIndex + 1);
      expect(transition.length).toBeGreaterThan(2);
      expect(transition[0].time - overview.time).toBeLessThan(400);
      expect(transition.map(({ zoom }) => zoom)).toEqual(
        transition.map(({ zoom }) => zoom).sort((a, b) => a - b)
      );

      const tree = page.locator('.react-flow');
      const canvas = await tree.boundingBox();
      const prophet = await tree.locator('[data-id="muhammad"]').boundingBox();
      expect(canvas).not.toBeNull();
      expect(prophet).not.toBeNull();
      expect(
        Math.abs(
          prophet!.x + prophet!.width / 2 - canvas!.x - canvas!.width / 2
        )
      ).toBeLessThan(2);
      expect(
        Math.abs(
          prophet!.y + prophet!.height / 2 - canvas!.y - canvas!.height / 2
        )
      ).toBeLessThan(2);
    });

    test('Android Prayers and settings sheet', async ({ page }) => {
      await page.addInitScript(() => {
        const state = {
          settings: {
            location: {
              label: 'Delhi',
              latitude: 28.61,
              longitude: 77.21,
              zone: 'Asia/Kolkata',
            },
            method: 'NORTH_AMERICA',
            hanafi: false,
            reminderModes: {},
            azanSound: 'adhan',
            fajrAzanSound: 'adhan-fajr',
            phoneSound: 'system-alarm',
          },
          sounds: [{ id: 'adhan', label: 'Azan', group: 'azan' }],
          times: { FAJR: Date.parse('2026-12-08T00:30:00Z') },
          nextPrayer: null,
          notificationsAllowed: false,
          exactAlarmsAllowed: false,
          scheduleAvailable: false,
        };
        Object.assign(window, {
          CapacitorCustomPlatform: { name: 'android' },
          Capacitor: {
            PluginHeaders: [
              {
                name: 'MuminbookPrayers',
                methods: ['getState', 'stopPreview', 'removeListener'].map(
                  (name) => ({
                    name,
                    rtype: 'promise',
                  })
                ),
              },
            ],
            nativePromise: async (_plugin: string, method: string) =>
              method === 'getState' ? state : undefined,
            nativeCallback: async () => 'fixture-listener',
          },
        });
      });
      await page.goto('/prayers');
      const settings = page.getByRole('button', { name: 'Prayer settings' });
      await expect(settings).toBeVisible();
      await screenshot(page, `prayers-${mode}.png`);
      await settings.click();
      await expect(
        page.getByRole('combobox', { name: 'Location' })
      ).toBeVisible();
      await screenshot(page, `prayer-settings-${mode}.png`);
    });
  });
}

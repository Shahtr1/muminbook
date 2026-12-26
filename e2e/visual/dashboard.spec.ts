import { expect, test } from '@playwright/test';
import { sadaSession } from './fixtures/sada-session';

const dailyPassages = {
  ayah: {
    name: 'Ash-Sharh',
    surah: 94,
    firstAyah: 5,
    lastAyah: 5,
    uuid: 6096,
    ayat: [
      {
        uuid: 6096,
        text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
        translation: 'For indeed, with hardship [will be] ease.',
      },
    ],
  },
  dua: {
    name: 'Al-Baqarah',
    surah: 2,
    firstAyah: 201,
    lastAyah: 201,
    uuid: 208,
    ayat: [
      {
        uuid: 208,
        text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
        translation:
          'Our Lord, give us in this world [that which is] good and in the Hereafter [that which is] good and protect us from the punishment of the Fire.',
      },
    ],
  },
};

for (const mode of ['light', 'dark'] as const) {
  test(`dashboard greeting and bounded tiles fit in ${mode} mode`, async ({
    page,
  }, info) => {
    await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.addInitScript(() => {
      localStorage.setItem(
        'muminbook-playback-v1:reader:sada',
        JSON.stringify({
          queue: [
            {
              id: '7:2',
              surah: 2,
              title: 'Al-Baqarah',
              arabic: 'البقرة',
              reciter: 'Mishari Rashid al-`Afasy · Murattal · Hafs',
              duration: 7264,
              recordingSetId: '7',
            },
          ],
          position: 1161,
        })
      );
    });
    await page.goto('/dashboard');
    const greeting = page.getByRole('heading', {
      name: 'As-salamu alaykum, Quran',
    });
    const main = page.getByRole('main');
    await expect(greeting).toBeVisible();
    await expect(main.locator('.dashboard-greeting')).toHaveCSS(
      'background-image',
      /radial-gradient.*linear-gradient/
    );
    await expect(main.getByText('السَّلَامُ عَلَيْكُمْ')).toHaveCSS(
      'font-family',
      /IndoPakNastaleeq/
    );
    const navbar = await page.locator('header').first().boundingBox();
    const panel = await main.locator('header').boundingBox();
    expect(panel!.y).toBeGreaterThanOrEqual(navbar!.y + navbar!.height);
    expect(await main.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
      page.viewportSize()!.width
    );
    await expect(main.locator('[data-dashboard-card]')).toHaveCount(7);
    for (const tile of await main.locator('.dashboard-card').all()) {
      await expect(tile).toHaveCSS(
        'background-image',
        /radial-gradient.*linear-gradient/
      );
    }
    const qibla = main.locator('[data-dashboard-card="qibla"]');
    const moveQibla = qibla.getByRole('button', { name: 'Move Qibla' });
    const grip = await moveQibla.boundingBox();
    const card = await qibla.boundingBox();
    const compass = await qibla
      .getByRole('button', { name: 'Compass' })
      .boundingBox();
    const qiblaTitle = await qibla.getByRole('heading').boundingBox();
    expect(grip!.y - card!.y).toBeLessThan(12);
    expect(card!.x + card!.width - (grip!.x + grip!.width)).toBeLessThan(12);
    expect(compass!.y - (qiblaTitle!.y + qiblaTitle!.height)).toBeGreaterThan(
      55
    );
    await expect(moveQibla).toHaveCSS('opacity', '0');
    if (!info.project.use.hasTouch) {
      await qibla.hover();
      await expect(moveQibla).toHaveCSS('opacity', '1');
      await page.mouse.move(0, 0);
      await expect(moveQibla).toHaveCSS('opacity', '0');
    }
    const files = main.getByRole('button', { name: 'My Files', exact: true });
    await expect(files).toBeVisible();
    await expect(files).toHaveText('');
    const shortcut = (await files.boundingBox())!;
    expect(shortcut.width).toBeLessThanOrEqual(104);
    const icon = (await files.locator('.dashboard-app-icon').boundingBox())!;
    expect(icon.height).toBeGreaterThanOrEqual(56);
    await expect(files.locator('svg linearGradient').first()).toHaveCount(1);
    expect(icon.y - shortcut.y).toBeGreaterThanOrEqual(6);
    expect(
      shortcut.y + shortcut.height - icon.y - icon.height
    ).toBeGreaterThanOrEqual(6);
    const [prayerTile, sadaTile, suhufTile, filesTile, familyTile] =
      await Promise.all(
        ['prayer', 'sada', 'suhuf', 'files', 'family'].map((id) =>
          main.locator(`[data-dashboard-card="${id}"]`).boundingBox()
        )
      );
    for (const neighbor of [prayerTile!, card!]) {
      expect(Math.abs(sadaTile!.width - neighbor.width)).toBeLessThanOrEqual(1);
      expect(sadaTile!.height).toBe(neighbor.height);
    }
    for (const neighbor of [filesTile!, familyTile!]) {
      expect(Math.abs(suhufTile!.width - neighbor.width)).toBeLessThanOrEqual(
        1
      );
      expect(suhufTile!.height).toBe(neighbor.height);
    }
    if (info.project.use.hasTouch) {
      expect(filesTile!.y).toBe(suhufTile!.y);
      expect(familyTile!.y).toBe(suhufTile!.y + suhufTile!.height + 18);
    } else {
      const quranTile = (await main
        .locator('[data-dashboard-card="ayah"] .dashboard-card')
        .boundingBox())!;
      const lastShortcut = (await main
        .locator('[data-dashboard-card="family"] .dashboard-card')
        .boundingBox())!;
      expect(quranTile.width).toBeGreaterThan(sadaTile!.width);
      expect(
        Math.abs(
          quranTile.x + quranTile.width - lastShortcut.x - lastShortcut.width
        )
      ).toBeLessThanOrEqual(1);
      expect(quranTile.height).toBe(sadaTile!.height + 104 + 18);
      expect(prayerTile!.x).toBe(card!.x);
      expect(card!.y).toBe(prayerTile!.y + prayerTile!.height + 18);
      expect(prayerTile!.x).toBeLessThan(quranTile.x);
      expect(quranTile.x).toBe(sadaTile!.x);
      expect(suhufTile!.y).toBe(familyTile!.y);
      expect(filesTile!.y).toBe(sadaTile!.y + sadaTile!.height + 18);
      expect(filesTile!.y + filesTile!.height - prayerTile!.y).toBe(
        5 * 104 + 4 * 18
      );
    }
    const player = main.getByRole('region', {
      name: 'vertical playback widget',
    });
    await expect(player.getByText('Al-Baqarah', { exact: true })).toBeVisible();
    await expect(player).toHaveCSS('--sada-control', '#d5edb3');
    await expect(
      main
        .getByRole('button', { name: 'Sada', exact: true })
        .locator('[data-sada-mark]')
    ).toHaveCSS(
      'color',
      mode === 'dark' ? 'rgb(106, 226, 217)' : 'rgb(39, 166, 159)'
    );
    const duration = (await player
      .locator('.playback-duration')
      .boundingBox())!;
    expect(duration.y + duration.height).toBeLessThanOrEqual(
      sadaTile!.y + sadaTile!.height - 6
    );
    await main.getByRole('button', { name: 'Daily Dua' }).click();
    await expect(
      main.getByText('Al-Baqarah 2:201', { exact: false })
    ).toBeVisible();
    await expect(main.getByText('Open Suhuf', { exact: true })).toHaveCount(0);
    await greeting.scrollIntoViewIfNeeded();
    const path = info.outputPath('dashboard.png');
    await page.screenshot({ path, fullPage: true });
    await info.attach('Dashboard', { path, contentType: 'image/png' });
  });
}

test('keyboard moves a dashboard tile and keeps its location across reload', async ({
  page,
}) => {
  await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
  await page.goto('/dashboard');
  const card = page.locator('[data-dashboard-card="family"]');
  const move = card.getByRole('button', { name: 'Move Family Tree' });
  await move.focus();
  await expect(move).toHaveCSS('opacity', '1');
  const before = await card.evaluate(
    (el) => (el as HTMLElement).style.transform
  );
  await move.press('Enter');
  await move.press('ArrowUp');
  await move.press('Enter');
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.transform))
    .not.toBe(before);
  const after = await card.evaluate(
    (el) => (el as HTMLElement).style.transform
  );
  await page.reload();
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.transform))
    .toBe(after);
  await page.getByRole('button', { name: 'Reset dashboard layout' }).click();
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.transform))
    .toBe(before);
});

test('dashboard drag starts on the card surface', async ({
  page,
  context,
}, info) => {
  await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
  await page.goto('/dashboard');
  const card = page.locator('[data-dashboard-card="qibla"]');
  await card.scrollIntoViewIfNeeded();
  const before = await card.evaluate(
    (el) => (el as HTMLElement).style.transform
  );
  const box = (await card.boundingBox())!;
  const x = box.x + 10;
  const y = box.y + 12;
  if (info.project.name === 'mobile') {
    const touch = await context.newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    await expect(card).toHaveAttribute('data-moving', 'true');
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x - box.width, y }],
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 242, { steps: 8 });
    await page.mouse.up();
  }
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.transform))
    .not.toBe(before);
});

test('daily Quran loading and retry occupy the card content area', async ({
  page,
}) => {
  await sadaSession(page);
  const gate = Promise.withResolvers<void>();
  let pending = true;
  await page.route('**/books/quran-dashboard?**', async (route) => {
    if (!pending) return route.fulfill({ json: dailyPassages });
    await gate.promise;
    return route.fulfill({
      status: 404,
      json: { message: 'Daily Quran unavailable' },
    });
  });
  await page.goto('/dashboard');
  const tile = page.locator('[data-dashboard-card="ayah"]');
  const loader = tile.getByRole('status', {
    name: 'Loading daily Quran passage',
  });
  await expect(loader).toBeVisible();
  const content = (await tile.locator('.dashboard-ayah-body').boundingBox())!;
  expect((await loader.boundingBox())!.height).toBe(content.height);
  expect(content.height).toBeGreaterThan(95);
  gate.resolve();
  const retry = tile.getByRole('button', { name: 'Retry loading text' });
  await expect(retry).toBeVisible();
  pending = false;
  await retry.click();
  await expect(
    tile.getByText('Ash-Sharh 94:5', { exact: false })
  ).toBeVisible();
});

test('web prayer schedule highlights the next prayer and combines its sunset time', async ({
  page,
  context,
}, info) => {
  await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
  await page.clock.setFixedTime(new Date('2026-12-26T13:00:00Z'));
  if (info.project.use.hasTouch) {
    await page.addInitScript(() =>
      localStorage.setItem('chakra-ui-color-mode', 'dark')
    );
  }
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 51.5, longitude: -0.1 });
  await page.route('https://api.aladhan.com/v1/timings/**', (route) => {
    const day = new URL(route.request().url()).pathname.includes('26-12')
      ? 26
      : 27;
    const times = {
      Fajr: '05:36',
      Sunrise: '06:39',
      Dhuhr: '12:20',
      Asr: '15:36',
      Maghrib: '18:01',
      Sunset: '18:01',
      Isha: '19:04',
    };
    return route.fulfill({
      json: {
        data: {
          timings: Object.fromEntries(
            Object.entries(times).map(([name, time]) => [
              name,
              `2026-12-${day}T${time}:00Z`,
            ])
          ),
        },
      },
    });
  });
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'Prayer times', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Prayer times' });
  await expect(dialog).toHaveCSS('border-radius', '24px');
  await expect(dialog.getByText('Sunset', { exact: true })).toHaveCount(1);
  await expect(dialog.locator('dt')).toHaveText([
    'Fajr',
    'Sunrise',
    'Dhuhr',
    'Asr',
    /Maghrib.*Sunset/,
    'Isha',
  ]);
  await expect(dialog.locator('[data-next-prayer]')).toContainText('Asr');
  const path = info.outputPath('prayer-times.png');
  await dialog.screenshot({ path });
  await info.attach('Prayer times', { path, contentType: 'image/png' });
});

test('the Android dashboard Adhan tile opens the existing prayer alarms', async ({
  page,
}) => {
  await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
  await page.addInitScript(() => {
    const methods = (...names: string[]) => [
      ...names.map((name) => ({ name, rtype: 'promise' })),
      { name: 'addListener', rtype: 'callback' },
      { name: 'removeListener', rtype: 'promise' },
    ];
    Object.assign(window, {
      CapacitorCustomPlatform: { name: 'android' },
      Capacitor: {
        PluginHeaders: [
          {
            name: 'MuminbookPrayers',
            methods: methods('getState', 'stopPreview'),
          },
          { name: 'RecitationDownloads', methods: methods('status') },
          { name: 'RecitationMedia', methods: methods('publish') },
        ],
        nativeCallback: () => 'test-listener',
        nativePromise: async (plugin: string, method: string) => {
          if (plugin !== 'MuminbookPrayers' || method !== 'getState') return {};
          return {
            settings: {
              location: {
                label: 'London',
                latitude: 51.5,
                longitude: -0.1,
                zone: 'Europe/London',
              },
              method: 'NORTH_AMERICA',
              hanafi: false,
              reminderModes: {},
            },
            sounds: [],
            times: {},
            nextPrayer: { name: 'ASR', time: Date.now() + 60_000 },
            notificationsAllowed: true,
            exactAlarmsAllowed: true,
            scheduleAvailable: true,
          };
        },
      },
    });
  });
  await page.goto('/dashboard');
  const main = page.getByRole('main');
  await expect(
    main.getByRole('heading', { name: 'Adhan', exact: true })
  ).toHaveCount(1);
  await expect(
    main.getByRole('heading', { name: 'Next Prayer', exact: true })
  ).toHaveCount(0);
  await expect(main.getByText('119° from true north')).toBeVisible();
  await main.getByRole('link', { name: 'Prayer alarms' }).click();
  await expect(page).toHaveURL('/prayers');
  await expect(
    page.getByRole('heading', { name: 'Prayers', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Prayer settings' })
  ).toBeVisible();
});

import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from '@playwright/test';
import { isSadaMedia, recitationMedia } from './fixtures/recitation-media';

import { sadaSession } from './fixtures/sada-session';
import { sadaAndroidWidget } from './fixtures/sada-android-widget';

for (const scenario of [
  { name: 'signed in and online', online: true, signedIn: true },
  {
    name: 'guest and online',
    online: true,
    signedIn: false,
  },
  {
    name: 'signed in and offline',
    online: false,
    signedIn: true,
  },
]) {
  test(`Android Sada widget opens the right view when ${scenario.name}`, async ({
    page,
  }) => {
    await sadaSession(page, scenario.signedIn ? {} : { '/user': null });
    await sadaAndroidWidget(page, { online: scenario.online, history: true });
    await page.goto('/login');
    await expect(page).toHaveURL('/sada/downloads?entry=widget');
    await expect(
      page.getByRole('region', { name: 'Saved recitations' })
    ).toBeVisible();
    await expect(page.locator('audio')).toHaveCount(0);
    const openOnline = page.getByRole('button', { name: 'Open Sada online' });
    if (scenario.online && scenario.signedIn) {
      await openOnline.click();
      await expect(page).toHaveURL('/sada');
      await expect(
        page.getByRole('region', { name: 'Browse recitations' })
      ).toBeVisible();
    } else {
      await expect(
        page.getByText(
          scenario.online
            ? 'Log in to use Sada online'
            : 'Offline · Downloads available'
        )
      ).toBeVisible();
      await expect(openOnline).toHaveCount(0);
    }
  });
}

test('Android Sada widget keeps Downloads usable while Render wakes', async ({
  page,
}, info) => {
  const apiOrigin = 'http://localhost:4005';
  await sadaSession(page);
  await sadaAndroidWidget(page, {
    online: true,
    dark: info.project.name === 'mobile',
    holdLibrary: true,
  });
  await page.route('**/backend-hosting.json', (route) =>
    route.fulfill({ json: { apiOrigin, wakeUpEnabled: true } })
  );
  const health = Promise.withResolvers<void>();
  await page.route(`${apiOrigin}/`, async (route) => {
    await health.promise;
    await route.fulfill({ json: { status: 'healthy' } });
  });

  try {
    await page.goto('/login');
    const surface = page.getByRole('main', { name: 'Sada', exact: true });
    const strip = surface.locator('.sada-online-access');
    const loader = surface.getByRole('status', { name: 'Loading Sada' });
    await expect(loader).toBeVisible();
    await expect(strip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(strip).toHaveCSS('background-image', 'none');
    await expect(surface).toHaveCSS('background-image', /radial-gradient/);
    const surfaceBounds = (await surface.boundingBox())!;
    const stripBounds = (await strip.boundingBox())!;
    const loaderBounds = (await loader.boundingBox())!;
    const ringBounds = (await loader
      .locator('[data-loading-ring]')
      .boundingBox())!;
    expect(loaderBounds.y).toBeCloseTo(stripBounds.y + stripBounds.height, 0);
    expect(loaderBounds.y + loaderBounds.height).toBeCloseTo(
      surfaceBounds.y + surfaceBounds.height,
      0
    );
    expect(ringBounds.x + ringBounds.width / 2).toBeCloseTo(
      loaderBounds.x + loaderBounds.width / 2,
      0
    );
    expect(ringBounds.y + ringBounds.height / 2).toBeCloseTo(
      loaderBounds.y + loaderBounds.height / 2,
      0
    );
    await page.evaluate(() =>
      window.dispatchEvent(new Event('sada-fixture-library-ready'))
    );
    const library = page.getByRole('region', { name: 'Saved recitations' });
    const connecting = page.getByText('Starting Sada online…');
    await expect(library).toBeVisible();
    await expect(connecting).toBeVisible();
    await library.getByRole('button', { name: 'Surahs', exact: true }).click();
    await expect(library.getByText('No downloaded surahs yet.')).toBeVisible();
    await expect(strip).toHaveCSS(
      'color-scheme',
      info.project.name === 'mobile' ? 'dark' : 'light'
    );
    const height = (await strip.boundingBox())?.height;
    expect(height).toBe(32);
    await expect(strip.locator('.sada-online-pill')).toHaveCSS(
      'background-image',
      /radial-gradient/
    );
    health.resolve();
    await expect(
      page.getByRole('button', { name: 'Open Sada online' })
    ).toBeVisible();
    expect((await strip.boundingBox())?.height).toBe(height);
    await expect(page).toHaveURL('/sada/downloads?entry=widget');
    await expect(library.getByText('No downloaded surahs yet.')).toBeVisible();
    if (info.project.name === 'mobile')
      await capture(page, info, 'open-sada-dark');
  } finally {
    health.resolve();
  }
});

test('Android Sada widget can retry the online connection from Downloads', async ({
  page,
}) => {
  await sadaSession(page);
  await sadaAndroidWidget(page, { online: true });
  let failed = false;
  await page.route('http://localhost:4005/user', (route) => {
    if (failed) return route.fallback();
    failed = true;
    return route.fulfill({ status: 503, json: {} });
  });
  await page.goto('/login');
  await expect(
    page.getByRole('region', { name: 'Saved recitations' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retry Sada online' }).click();
  await expect(
    page.getByRole('button', { name: 'Open Sada online' })
  ).toBeVisible();
});

for (const scenario of [
  {
    name: 'resumes the saved recitation',
    control: 'toggle',
    wanted: '7:1',
    position: 12,
  },
  {
    name: 'skips to the next saved recitation',
    control: 'next',
    wanted: '7:2',
    position: 0,
  },
  {
    name: 'skips to the previous saved recitation',
    control: 'previous',
    wanted: '7:1',
    position: 1,
    index: 1,
    recordingId: '7:2',
  },
  {
    name: 'wraps to the first saved recitation with Repeat all',
    control: 'next',
    wanted: '7:1',
    position: 1,
    index: 1,
    recordingId: '7:2',
    repeat: 'all',
  },
] as const) {
  test(`Android Sada widget ${scenario.name} with the app closed and offline`, async ({
    page,
  }) => {
    await sadaSession(page);
    await sadaAndroidWidget(page, {
      online: false,
      history: true,
      saved: ['7:1', '7:2'],
      sessionId: 'suhuf:reader',
      ...scenario,
    });
    await page.route('**/local-fixture/*.wav', recitationMedia(90));
    const outbound: string[] = [];
    page.on('request', (request) => {
      if (
        /localhost:4005\/(?:user|books\/quran-recitations)/.test(request.url())
      )
        outbound.push(request.url());
    });
    await page.goto('/login');
    await expect(
      page.getByRole('region', { name: 'Now Playing' })
    ).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute(
      'data-widget-playback',
      `suhuf:reader/${scenario.wanted}/playing`
    );
    const audio = page.locator('audio');
    await expect(audio).toHaveJSProperty('paused', false);
    if (scenario.control === 'toggle') {
      expect(
        await audio.evaluate((element: HTMLAudioElement) => element.currentTime)
      ).toBeGreaterThanOrEqual(scenario.position);
    }
    expect(outbound).toEqual([]);
  });
}

test('Android Sada widget waits for a session before resuming streamed audio', async ({
  page,
}) => {
  await sadaSession(page);
  await sadaAndroidWidget(page, {
    online: true,
    history: true,
    control: 'toggle',
  });
  const session = Promise.withResolvers<void>();
  await page.route('http://localhost:4005/user', async (route) => {
    await session.promise;
    await route.fallback();
  });
  try {
    await page.goto('/login');
    await expect(
      page.getByRole('region', { name: 'Saved recitations' })
    ).toBeVisible();
    await expect(page.locator('audio')).toHaveCount(0);
    session.resolve();
    await expect(page.locator('html')).toHaveAttribute(
      'data-widget-playback',
      'sada/7:1/playing'
    );
  } finally {
    session.resolve();
  }
});

test('Android Sada widget resumes a download before the online session is ready', async ({
  page,
}) => {
  await sadaSession(page);
  await sadaAndroidWidget(page, {
    online: true,
    history: true,
    control: 'toggle',
    saved: ['7:1'],
  });
  await page.route('**/local-fixture/*.wav', recitationMedia(90));
  const session = Promise.withResolvers<void>();
  await page.route('http://localhost:4005/user', async (route) => {
    await session.promise;
    await route.fallback();
  });
  try {
    await page.goto('/login');
    await expect(page.getByText('Connecting to Sada…')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute(
      'data-widget-playback',
      'sada/7:1/playing'
    );
    await expect(page.locator('audio')).toHaveJSProperty('paused', false);
  } finally {
    session.resolve();
  }
});

for (const scenario of [
  {
    name: 'stream is offline',
    online: false,
    control: 'toggle',
    recordingId: '7:1',
    message: 'Connect to the internet to play this recitation.',
  },
  {
    name: 'session has expired',
    online: true,
    control: 'toggle',
    recordingId: '7:1',
    message: 'Log in to play this recitation online.',
  },
  {
    name: 'stored recording no longer matches',
    online: false,
    control: 'toggle',
    recordingId: '7:3',
    message: 'This recitation is no longer in the playback queue.',
  },
  {
    name: 'queue has ended',
    online: false,
    control: 'next',
    recordingId: '7:2',
    index: 1,
    message: 'There is no next recitation in this queue.',
  },
] as const) {
  test(`Android Sada widget leaves Downloads open when the ${scenario.name}`, async ({
    page,
  }) => {
    await sadaSession(page, { '/user': null });
    if (scenario.online) {
      await page.route('http://localhost:4005/user', (route) =>
        route.fulfill({
          status: 401,
          json: { errorCode: 'InvalidAccessToken' },
        })
      );
      await page.route('http://localhost:4005/auth/refresh', (route) =>
        route.fulfill({ status: 401, json: {} })
      );
    }
    await sadaAndroidWidget(page, { history: true, ...scenario });
    await page.goto('/login');
    await expect(page.getByText(scenario.message)).toBeVisible();
    await expect(page).toHaveURL('/sada/downloads?entry=widget');
    await expect(page.locator('audio')).toHaveCount(0);
    if (scenario.recordingId === '7:3') {
      await expect(page.locator('html')).toHaveAttribute(
        'data-widget-forgotten',
        '7:3'
      );
    }
  });
}

test('Android Sada queues the next surah and offers a manual retry after automatic recovery fails', async ({
  page,
}, info) => {
  await sadaSession(page, {
    '/books/quran-recitations': [
      {
        id: '7',
        name: 'Mishary Rashid Alafasy',
        style: 'Murattal',
        beta: false,
      },
    ],
    '/books/offline/indopak/revision': { revision: null },
    '/books/offline/sahih/revision': { revision: null },
  });
  await page.addInitScript(() => {
    const methods = (...names: string[]) =>
      names.map((name) => ({ name, rtype: 'promise' }));
    const enqueued: string[] = [];
    let library: string | undefined;
    Object.assign(window, {
      CapacitorCustomPlatform: { name: 'android' },
      Capacitor: {
        PluginHeaders: [
          {
            name: 'RecitationDownloads',
            methods: [
              ...methods(
                'readLibrary',
                'writeLibrary',
                'status',
                'beginBatch',
                'enqueue',
                'endBatch',
                'removeListener'
              ),
              { name: 'addListener', rtype: 'callback' },
            ],
          },
          {
            name: 'OfflineReading',
            methods: methods('read', 'write', 'removePrefix'),
          },
          {
            name: 'RecitationMedia',
            methods: [
              ...methods('publish', 'removeListener'),
              { name: 'addListener', rtype: 'callback' },
            ],
          },
        ],
        nativePromise: async (
          _plugin: string,
          method: string,
          options: { key: string; value: string }
        ) => {
          const html = document.documentElement;
          switch (method) {
            case 'readLibrary':
              return { value: library };
            case 'writeLibrary':
              library = options.value;
              break;
            case 'beginBatch':
              return { token: 'test-batch' };
            case 'enqueue':
              enqueued.push(options.key);
              html.dataset.enqueued = enqueued.join(',');
              break;
            case 'status':
              return Object.fromEntries(
                enqueued.map((key) => [
                  key,
                  html.dataset.completed?.split(',').includes(key)
                    ? { state: 'ready', url: 'file:///saved.mp3' }
                    : html.dataset.failed === key &&
                        enqueued.filter((recording) => recording === key)
                          .length <= 2
                      ? { state: 'failed', reason: 503 }
                      : { state: 'active', progress: 0.25 },
                ])
              );
            default:
              return {};
          }
        },
        nativeCallback: async () => 'test-listener',
      },
    });
  });
  await page.goto('/sada');
  const sada = page.getByRole('main', { name: 'Sada' });
  const click = (button: Locator) =>
    info.project.name === 'mobile' ? button.tap() : button.click();
  await click(
    sada.getByRole('button', { name: 'Download Al-Fatihah', exact: true })
  );
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-enqueued', '7:1');
  await click(
    sada.getByRole('button', { name: 'Download Al-Baqarah', exact: true })
  );

  const queued = sada.getByRole('button', {
    name: 'Al-Baqarah added to queue',
  });
  await expect(page.getByText('Added to queue', { exact: true })).toBeVisible();
  await expect(queued).toBeVisible();
  await expect(queued).toBeDisabled();
  await expect(html).toHaveAttribute('data-enqueued', '7:1');
  await click(sada.getByRole('button', { name: 'Downloaded only' }));
  await expect(sada.getByText('Queued', { exact: true })).toBeVisible();
  await expect(
    sada.getByRole('button', { name: 'Cancel download for Al-Baqarah' })
  ).toBeVisible();

  await html.evaluate((element) => {
    element.dataset.completed = '7:1';
  });
  await expect(html).toHaveAttribute('data-enqueued', '7:1,7:2');
  await expect(
    sada.getByRole('button', { name: 'Downloading Al-Baqarah' })
  ).toBeVisible();
  await html.evaluate((element) => {
    element.dataset.failed = '7:2';
  });
  await expect(html).toHaveAttribute('data-enqueued', '7:1,7:2,7:2');
  await expect(sada.getByText('Audio server returned HTTP 503')).toBeVisible();
  await expect(
    sada.getByRole('img', { name: 'Al-Fatihah downloaded' })
  ).toBeVisible();
  const retry = sada.getByRole('button', {
    name: 'Retry download for Al-Baqarah',
  });
  await expect(retry).toBeEnabled();
  await click(retry);
  await expect(html).toHaveAttribute('data-enqueued', '7:1,7:2,7:2,7:2');
  await html.evaluate((element) => {
    element.dataset.completed = '7:1,7:2';
  });
  await expect(
    sada.getByRole('img', { name: 'Al-Baqarah downloaded' })
  ).toBeVisible();
});

test('Android Library confirms a queued book and shows progress until it is saved', async ({
  page,
}, info) => {
  const title = 'Ibn Kathir — Abridged';
  const surahs = Array.from({ length: 114 }, (_, index) => ({
    _id: String(index + 1),
    uuid: index + 1,
    totalAyat: index === 113 ? 6123 : 1,
  }));
  await sadaSession(page, {
    '/books': [
      { _id: 'book', uuid: 'ibn-kathir', label: title, readingStatus: 'ready' },
    ],
    '/books/favourites': [],
    '/books/offline/sahih/revision': { revision: null },
    '/books/offline/ibn-kathir/revision': { revision: 'fixture' },
    '/books/offline/surahs': surahs,
  });
  const initialEdition = Promise.withResolvers<void>();
  await page.route('**/books/offline/indopak/revision', async (route) => {
    await initialEdition.promise;
    await route.fulfill({ json: { revision: null } });
  });
  const bookPage = Promise.withResolvers<void>();
  await page.route('**/books/offline/ibn-kathir/page?**', async (route) => {
    await bookPage.promise;
    await route.fulfill({
      json: {
        data: [
          {
            uuid: 1,
            surahId: '1',
            ayahNumber: 1,
            content: { text: 'Sample passage', tafsir: { endUuid: 6236 } },
          },
        ],
        nextCursor: 6236,
        hasNext: false,
      },
    });
  });
  await page.addInitScript(() => {
    const data = new Map<string, string>();
    const methods = (...names: string[]) =>
      names.map((name) => ({ name, rtype: 'promise' }));
    Object.assign(window, {
      CapacitorCustomPlatform: { name: 'android' },
      Capacitor: {
        PluginHeaders: [
          {
            name: 'OfflineReading',
            methods: methods('read', 'write', 'removePrefix'),
          },
          {
            name: 'DownloadNotifications',
            methods: methods('request', 'show'),
          },
          {
            name: 'RecitationMedia',
            methods: [
              ...methods('publish', 'removeListener'),
              { name: 'addListener', rtype: 'callback' },
            ],
          },
          {
            name: 'RecitationDownloads',
            methods: [
              { name: 'addListener', rtype: 'callback' },
              ...methods('removeListener'),
            ],
          },
        ],
        nativePromise: async (
          _plugin: string,
          method: string,
          options: { key: string; data: string }
        ) => {
          if (method === 'write') data.set(options.key, options.data);
          return method === 'read' ? { data: data.get(options.key) } : {};
        },
        nativeCallback: async () => 'test-listener',
      },
    });
  });

  try {
    const preparing = page.waitForRequest('**/books/offline/indopak/revision');
    await page.goto('/library/books');
    await preparing;
    const download = page.getByRole('button', {
      name: `Download ${title}`,
      exact: true,
    });
    if (info.project.name === 'mobile') await download.tap();
    else await download.click();
    await expect(
      page.getByText('Added to queue', { exact: true })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: `${title} added to queue` })
    ).toBeDisabled();
    initialEdition.resolve();
    await expect(
      page.getByRole('button', { name: `Downloading ${title}` })
    ).toBeDisabled();
    bookPage.resolve();
    await expect(
      page.getByRole('button', { name: `Read ${title} offline` })
    ).toBeEnabled();
  } finally {
    initialEdition.resolve();
    bookPage.resolve();
  }
});

for (const mode of ['light', 'dark'] as const) {
  test(`Sada reciter style tabs and help fit in ${mode} mode`, async ({
    page,
  }, info) => {
    await sadaSession(page, {
      '/books/quran-recitations': [
        {
          id: '1',
          name: 'Abdul Basit',
          style: 'Mujawwad',
          qiraat: 'Hafs',
          beta: false,
        },
        {
          id: '7',
          name: 'Alafasy',
          style: 'Murattal',
          qiraat: 'Hafs',
          beta: false,
        },
        {
          id: '12',
          name: 'Al-Husary',
          style: 'Muallim',
          qiraat: 'Hafs',
          beta: false,
        },
      ],
    });
    await page.addInitScript(
      (value) => localStorage.setItem('chakra-ui-color-mode', value),
      mode
    );
    await page.goto('/sada');
    const browse = page.getByRole('region', { name: 'Browse recitations' });
    await browse.getByRole('button', { name: 'Reciters', exact: true }).click();
    const tabs = browse.getByRole('group', { name: 'Recitation style' });
    const mujawwad = tabs.getByRole('button', { name: 'Mujawwad' });
    const help = browse.getByRole('button', {
      name: 'About recitation styles',
    });
    await expect(mujawwad).toHaveCSS('min-height', '28px');
    await expect(
      browse.getByRole('button', { name: /Alafasy · Murattal/ })
    ).toBeVisible();
    await mujawwad.click();
    await expect(
      browse.getByRole('button', { name: /Abdul Basit · Mujawwad/ })
    ).toBeVisible();
    await expect(browse.getByRole('button', { name: /Al-Husary/ })).toHaveCount(
      0
    );
    const tabBounds = (await mujawwad.boundingBox())!;
    const helpBounds = (await help.boundingBox())!;
    expect(helpBounds.x - tabBounds.x - tabBounds.width).toBeLessThan(12);
    await help.click();
    const details = page.getByRole('dialog', { name: 'Recitation styles' });
    await expect(details).toHaveCSS('padding-inline-start', '16px');
    await expect(details.locator('[data-part="arrow-tip"]')).toHaveCSS(
      'background-color',
      mode === 'dark' ? 'rgb(27, 29, 31)' : 'rgb(255, 255, 255)'
    );
    await capture(page, info, 'sada-recitation-styles');
    await expectNoOverflow(page);
  });
}

async function capture(page: Page | Locator, info: TestInfo, name: string) {
  const path = info.outputPath(`${name}.png`);
  await page.screenshot({ path });
  await info.attach(name, { path, contentType: 'image/png' });
}

async function expectNoOverflow(page: Page) {
  const sada = page.getByRole('main', { name: 'Sada' });
  expect(
    await sada.evaluate(
      (element) =>
        element.scrollWidth <= element.clientWidth &&
        element.scrollHeight <= element.clientHeight
    )
  ).toBe(true);
}

async function expectLibraryEdge(browse: Locator, populated: boolean) {
  const card = browse.locator('.sada-library');
  await expect(card).toHaveCSS(
    'border-bottom-width',
    populated ? '0px' : '1px'
  );
  const distance = await card.evaluate((element) => {
    const bottom = element.getBoundingClientRect().bottom;
    return element.parentElement!.getBoundingClientRect().bottom - bottom;
  });
  if (populated) {
    expect(Math.abs(distance)).toBeLessThan(1);
    await expect(card.locator('.sada-library-scroll')).toHaveCSS(
      'padding-bottom',
      '0px'
    );
  } else {
    expect(distance).toBeGreaterThan(10);
  }
}

test('Sada uses the same list edge for all populated Browse categories', async ({
  page,
}, info) => {
  await sadaSession(page);
  await page.goto('/sada', { waitUntil: 'domcontentloaded' });
  const browse = page.getByRole('region', { name: 'Browse recitations' });
  for (const [category, empty] of [
    ['Surahs', 'No matching recordings.'],
    ['Reciters', 'No matching reciters.'],
    ['Playlists', 'No matching playlists.'],
  ]) {
    await browse.getByRole('button', { name: category, exact: true }).click();
    const search = browse.getByPlaceholder(/^Search/);
    await search.fill('');
    await expectLibraryEdge(browse, true);
    if (category !== 'Surahs')
      await capture(page, info, category.toLowerCase());
    await search.fill('no-match-for-this-search');
    await expect(browse.getByText(empty)).toBeVisible();
    await expectLibraryEdge(browse, false);
  }
});

for (const mode of ['light', 'dark'] as const) {
  test(`Android Sada removes saved recitations and resets playback in ${mode} mode`, async ({
    page,
  }, info) => {
    await sadaSession(page, { '/user': null });
    await page.addInitScript((mode) => {
      localStorage.setItem('muminbook-appearance', mode);
      let failNextRemoval = mode === 'dark';
      const tracks = ['Al-Fatihah', 'Al-Baqarah'].map((title, index) => ({
        id: `7:${index + 1}`,
        surah: index + 1,
        title,
        arabic: '',
        reciter: 'Alafasy',
        duration: 90,
        recordingSetId: '7',
      }));
      let library = JSON.stringify({
        groups: [
          ...tracks.map((track) => ({
            id: `track:${track.id}`,
            title: track.title,
            tracks: [track],
          })),
          { id: 'playlist:sample', title: 'Sample playlist', tracks },
        ],
        mobileData: false,
      });
      const saved = new Map(
        tracks.map((track) => [
          track.id,
          {
            state: 'ready',
            url: `https://download.quranicaudio.com/test/${track.surah}.wav`,
          },
        ])
      );
      Object.assign(window, {
        CapacitorCustomPlatform: { name: 'android' },
        Capacitor: {
          PluginHeaders: [
            {
              name: 'OfflineReading',
              methods: ['read', 'removePrefix'].map((name) => ({
                name,
                rtype: 'promise',
              })),
            },
            {
              name: 'RecitationMedia',
              methods: [
                { name: 'publish', rtype: 'promise' },
                { name: 'forget', rtype: 'promise' },
                { name: 'addListener', rtype: 'callback' },
                { name: 'removeListener', rtype: 'promise' },
              ],
            },
            {
              name: 'RecitationDownloads',
              methods: [
                'readLibrary',
                'writeLibrary',
                'status',
                'remove',
                'addListener',
                'removeListener',
              ].map((name) => ({
                name,
                rtype: name === 'addListener' ? 'callback' : 'promise',
              })),
            },
          ],
          nativePromise: async (
            _plugin: string,
            method: string,
            options: {
              key: string;
              value: string;
              state: { title: string } | null;
              recordingId: string;
            }
          ) => {
            switch (method) {
              case 'read': {
                const key = options.key;
                if (key.startsWith('edition:')) {
                  return {
                    data: JSON.stringify({
                      source: key.slice(8),
                      revision: 'test',
                      copy: 'test',
                      starts: [1],
                      surahs: [{ uuid: 1, totalAyat: 7 }],
                      checkedAt: Date.now(),
                    }),
                  };
                }
                if (key === 'timings:7:1:')
                  return {
                    data: JSON.stringify([
                      { ayah: 1, startMs: 0, endMs: 90000 },
                    ]),
                  };
                if (key.startsWith('book:'))
                  return {
                    data: JSON.stringify(
                      Array.from({ length: 7 }, (_, index) => ({
                        uuid: index + 1,
                        ayahNumber: index + 1,
                        content: {
                          text: `${key.includes('indopak') ? 'Arabic' : 'English'} saved ayah ${index + 1}`,
                        },
                      }))
                    ),
                  };
                return {};
              }
              case 'publish':
                document.documentElement.dataset.testNowPlaying =
                  options.state?.title ?? '';
                return;
              case 'forget':
                document.documentElement.dataset.widgetForgotten =
                  options.recordingId;
                return;
              case 'readLibrary':
                return { value: library };
              case 'writeLibrary':
                library = options.value;
                return;
              case 'status':
                return Object.fromEntries(saved);
              case 'remove':
                if (failNextRemoval) {
                  failNextRemoval = false;
                  throw new Error('Fixture removal failed');
                }
                saved.delete(options.key);
                return;
            }
          },
          nativeCallback: async () => 'fixture-listener',
        },
      });
    }, mode);
    await page.goto('/sada/downloads');
    const header = page.getByRole('banner');
    await expect(header.getByText('Downloads', { exact: true })).toBeVisible();
    await expect(
      header.getByRole('button', { name: 'Close window' })
    ).toBeVisible();
    const library = page.getByRole('region', { name: 'Saved recitations' });
    const click = (button: Locator) =>
      info.project.name === 'mobile' ? button.tap() : button.click();
    for (const category of ['Reciters', 'Playlists', 'Surahs']) {
      await click(library.getByRole('button', { name: category, exact: true }));
      await expectLibraryEdge(library, true);
    }
    await click(library.getByRole('button', { name: /Al-Fatihah.*Alafasy/ }));
    const dock = page.locator('.sada-dock');
    await expect(dock.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute(
      'data-test-now-playing',
      'Al-Fatihah'
    );
    const audio = page.locator('audio');
    await audio.evaluate((element) => {
      element.dataset.testPlayback = 'original';
    });
    await click(page.getByRole('link', { name: 'Log in' }));
    await expect(page).toHaveURL(/\/login$/);
    await expect(audio).toHaveAttribute('data-test-playback', 'original');
    await expect(audio).toHaveJSProperty('paused', false);
    await page.goBack();
    await expect(dock.getByRole('button', { name: 'Pause' })).toBeVisible();
    await click(
      dock.getByRole('button', { name: 'Open Now Playing, Al-Fatihah' })
    );
    const nowPlaying = page.getByRole('region', { name: 'Now Playing' });
    const activeAyah = nowPlaying.getByRole('region', {
      name: 'Surah 1, ayah 1',
    });
    await expect(activeAyah).toContainText('Arabic saved ayah 1');
    await expect(activeAyah).toContainText('English saved ayah 1');
    await click(
      nowPlaying.getByRole('button', { name: 'Downloads', exact: true })
    );

    const search = library.getByPlaceholder('Search by surah or reciter');
    await search.focus();
    const second = library.getByRole('button', {
      name: 'Remove Al-Baqarah from all downloads',
    });
    const dialog = page.getByRole('dialog', { name: 'Remove download?' });
    const confirm = dialog.getByRole('button', { name: 'Remove', exact: true });
    await click(second);
    await expect(confirm).toHaveCSS('background-color', 'rgb(213, 237, 179)');
    await expect(dialog).toHaveCSS(
      'background-color',
      mode === 'dark' ? 'rgb(27, 29, 31)' : 'rgb(255, 255, 255)'
    );
    await capture(page, info, 'sada-remove-download');
    await click(dialog.getByRole('button', { name: 'Cancel' }));
    await expect(second).toBeVisible();
    await click(second);
    await click(confirm);
    if (mode === 'dark') {
      await expect(
        page.getByText('Could not remove some recordings. Try again.')
      ).toBeVisible();
      await click(second);
      await click(confirm);
    }
    await expect(second).toHaveCount(0);
    await expect(dock.getByRole('button', { name: 'Pause' })).toBeVisible();

    await click(
      library.getByRole('button', {
        name: 'Remove Al-Fatihah from all downloads',
      })
    );
    await click(confirm);
    await expect(dock).toHaveAttribute('data-active-track', 'false');
    await expect(page.locator('audio')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute(
      'data-test-now-playing',
      ''
    );
    await expect(page.locator('html')).toHaveAttribute(
      'data-widget-forgotten',
      '7:1'
    );
    const card = library.locator('.sada-library');
    await expect(library.getByText('No downloaded surahs yet.')).toBeVisible();
    await expectLibraryEdge(library, false);
    const surahsHeight = await card.evaluate((element) => element.clientHeight);
    for (const category of ['Reciters', 'Playlists']) {
      await click(library.getByRole('button', { name: category, exact: true }));
      if (category === 'Playlists') {
        await expect(
          library.getByRole('button', { name: 'Sample playlist 0 saved' })
        ).toBeVisible();
        await click(
          library.getByRole('button', { name: 'Remove Sample playlist' })
        );
        await click(confirm);
      }
      await expect(
        library.getByText(`No downloaded ${category.toLowerCase()} yet.`)
      ).toBeVisible();
      await expectLibraryEdge(library, false);
      const height = await card.evaluate((element) => element.clientHeight);
      if (category === 'Reciters') {
        await expect(
          library.getByRole('group', { name: 'Recitation style' })
        ).toBeVisible();
        expect(height).toBeGreaterThan(surahsHeight);
      } else expect(height).toBe(surahsHeight);
    }
    await capture(page, info, 'sada-empty-downloads');
  });
}

for (const mode of ['light', 'dark'] as const) {
  test(`Sada playback popover arrow matches its palette in ${mode} mode`, async ({
    page,
  }, info) => {
    await sadaSession(page);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.goto('/sada', { waitUntil: 'domcontentloaded' });
    await page
      .getByRole('list', { name: 'Recordings' })
      .getByRole('button', { name: /Al-Fatihah.*Alafasy/ })
      .click();
    await page
      .getByRole('button', { name: 'Playback controls for Sada' })
      .click();

    const popover = page.getByRole('dialog', { name: 'Al-Fatihah' });
    const arrow = popover.locator('[data-part="arrow-tip"]');
    await expect(arrow).toBeVisible();
    await expect(arrow).toHaveCSS(
      'background-color',
      mode === 'light' ? 'rgba(249, 251, 247, 0.93)' : 'rgba(35, 38, 38, 0.93)'
    );
    await expect(arrow).toHaveCSS(
      'border-top-color',
      await popover.evaluate(
        (element) => getComputedStyle(element).borderTopColor
      )
    );
    await capture(page, info, `playback-popover-${mode}`);
  });

  test(`Sada follows the recited ayah and fits its translation in ${mode} mode`, async ({
    page,
  }, info) => {
    const arabic = [
      'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      'اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ',
      'الرَّحْمٰنِ الرَّحِيْمِ',
    ];
    const english = [
      'In the name of Allāh, the Entirely Merciful, the Especially Merciful.',
      '[All] praise is [due] to Allāh, Lord of the worlds.',
      'The Entirely Merciful, the Especially Merciful,',
    ];
    const longTranslation =
      'Long translation sample. '.repeat(130) + 'End of the long ayah.';
    const longArabic = Array(22).fill(arabic[2]).join(' ');
    const mediumArabic = Array(3).fill(arabic[1]).join(' ');
    const mediumTranslation =
      'A complete translation can wrap onto several lines. '.repeat(4).trim();
    const pageData = (texts: string[]) => ({
      data: texts.map((text, index) => ({
        uuid: index + 1,
        ayahNumber: index + 1,
        surahId: 'opening',
        content: { text },
      })),
    });
    const translationPage = pageData([
      ...english,
      longTranslation,
      mediumTranslation,
    ]);
    const translation = translationPage.data[0];
    await sadaSession(page, {
      '/books/surahs': [{ _id: 'opening', uuid: 1, totalAyat: 5 }],
      '/books/indopak': pageData([...arabic, longArabic, mediumArabic]),
      '/books/sahih': {
        data: [
          {
            ...translation,
            content: {
              ...translation.content,
              footnotes: [
                {
                  id: 1,
                  marker: '1',
                  offset: english[0].length,
                  text: 'Translator note',
                },
              ],
            },
          },
          ...translationPage.data.slice(1),
        ],
      },
      '/books/quran-recitations/7/1': {
        audioUrl:
          'https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/1.mp3',
        timings: [
          { ayah: 1, startMs: 0, endMs: 7000 },
          { ayah: 2, startMs: 7000, endMs: 30000 },
          { ayah: 3, startMs: 30000, endMs: 50000 },
          { ayah: 4, startMs: 50000, endMs: 70000 },
          { ayah: 5, startMs: 70000, endMs: 90000 },
        ],
      },
    });
    await page.addInitScript(
      (value) => localStorage.setItem('chakra-ui-color-mode', value),
      mode
    );
    const reads: string[] = [];
    page.on('request', (request) => {
      const { pathname } = new URL(request.url());
      if (pathname === '/books/indopak' || pathname === '/books/sahih')
        reads.push(pathname);
    });
    await page.goto('/sada', { waitUntil: 'domcontentloaded' });
    const sada = page.getByRole('main', { name: 'Sada' });
    const recording = sada
      .getByRole('list', { name: 'Recordings' })
      .getByRole('button', { name: /Al-Fatihah.*Mishary Rashid Alafasy/ });
    await recording.click();
    await expect(
      sada.getByRole('button', { name: 'Pause', exact: true })
    ).toBeVisible({ timeout: 15_000 });
    expect(reads).toEqual([]);
    const mini = sada.getByRole('button', {
      name: 'Open Now Playing, Al-Fatihah',
    });
    if (info.project.name === 'mobile') await mini.tap();
    else await mini.click();
    const overlay = sada.getByRole('region', { name: 'Recitation text' });
    const first = overlay.getByRole('region', { name: 'Surah 1, ayah 1' });
    await expect(first.getByText(arabic[0], { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(first.getByText(english[0], { exact: true })).toBeVisible();
    await expect(
      overlay.getByRole('button', { name: /footnote/i })
    ).toHaveCount(0);
    await expect(overlay.getByText('Translator note')).toHaveCount(0);
    if (mode === 'light')
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    await overlay.evaluate((element) => {
      const original = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const animation = original.apply(this, args);
        if (this instanceof HTMLElement && this.dataset.ayahTransition) {
          const frames = (animation.effect as KeyframeEffect).getKeyframes();
          const start = new DOMMatrix(String(frames[0]?.transform)).m42;
          const end = new DOMMatrix(String(frames.at(-1)?.transform)).m42;
          const direction = start > end ? 'up' : 'down';
          const previousDirection = element.getAttribute(
            'data-motion-direction'
          );
          const references =
            previousDirection === direction
              ? (element.getAttribute('data-motion-references') ?? '')
              : '';
          element.setAttribute(
            'data-motion-references',
            `${references} ${this.dataset.ayahTransition}`.trim()
          );
          element.setAttribute('data-motion-direction', direction);
          element.setAttribute(
            'data-motion-duration',
            String(animation.effect?.getTiming().duration)
          );
        }
        return animation;
      };
    });
    const audio = page.locator('audio');
    await audio.evaluate((element) => {
      element.currentTime = 6.7;
    });
    const second = overlay.getByRole('region', { name: 'Surah 1, ayah 2' });
    await expect(second).toBeVisible();
    if (mode === 'light') {
      await expect(overlay).toHaveAttribute(
        'data-motion-references',
        '1:1 1:2 1:3'
      );
      await expect(overlay).toHaveAttribute('data-motion-direction', 'up');
      await expect(overlay).toHaveAttribute('data-motion-duration', '350');
    } else {
      await expect(overlay).not.toHaveAttribute('data-motion-direction');
    }
    await sada.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(second.getByText(arabic[1], { exact: true })).toBeInViewport({
      ratio: 1,
    });
    await expect(second.getByText(english[1], { exact: true })).toBeInViewport({
      ratio: 1,
    });
    await expect(second).toHaveCSS('overflow-y', 'auto');
    await expect(second).toHaveCSS('scrollbar-width', 'none');
    expect(
      await second.evaluate(
        (element) => element.scrollHeight <= element.clientHeight + 1
      )
    ).toBe(true);
    const duration = sada.getByRole('button', { name: 'Show time remaining' });
    await expect(duration).toHaveText('1:30');
    await duration.press('Enter');
    await expect(duration).toHaveText(/^-/);
    await duration.click();
    await expect(duration).toHaveText('1:30');
    await capture(sada, info, 'ayah-overlay');
    if (mode === 'light') {
      await audio.evaluate((element) => {
        element.currentTime = 1;
      });
      await expect(overlay).toHaveAttribute(
        'data-motion-references',
        '1:1 1:2 1:3'
      );
      await expect(overlay).toHaveAttribute('data-motion-direction', 'down');
      await audio.evaluate((element) => {
        element.currentTime = 8;
      });
      await expect(second).toBeVisible();
      await sada.getByRole('button', { name: 'Play', exact: true }).click();
      const queue = sada.getByRole('button', {
        name: 'Recitation list',
        exact: true,
      });
      await queue.click();
      const sheet = page.getByRole('dialog', { name: 'Recitation list' });
      await expect(
        sheet.getByRole('list', { name: 'Recitations' })
      ).toBeVisible();
      await sheet
        .getByRole('button', { name: 'Close recitation list' })
        .click();
      await expect(sheet).toBeHidden();
      await expect(queue).toBeFocused();
      await expect(page).toHaveURL('/sada?view=now-playing');
      await sada.getByRole('button', { name: 'Pause', exact: true }).click();
    }
    if (info.project.name === 'mobile') {
      await page.setViewportSize({ width: 360, height: 640 });
      await expect(second.getByText(arabic[1], { exact: true })).toBeInViewport(
        { ratio: 1 }
      );
      await expect(
        second.getByText(english[1], { exact: true })
      ).toBeInViewport({ ratio: 1 });
    }
    await audio.evaluate((element) => {
      element.currentTime = 51;
    });
    const long = overlay.getByRole('region', { name: 'Surah 1, ayah 4' });
    await expect(long).toBeVisible();
    await expect(long.locator('.sada-ayah-arabic')).toHaveText(longArabic);
    await expect(long.locator('.sada-ayah-translation')).toHaveText(
      longTranslation
    );
    await expect
      .poll(() =>
        long.evaluate((element) => element.scrollHeight - element.clientHeight)
      )
      .toBeGreaterThan(0);
    expect(
      await long.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
        const text = element.querySelector('.sada-ayah-translation')!;
        return (
          text.getBoundingClientRect().bottom <=
          element.getBoundingClientRect().bottom
        );
      })
    ).toBe(true);
    await audio.evaluate((element) => {
      element.currentTime = 71;
    });
    const medium = overlay.getByRole('region', { name: 'Surah 1, ayah 5' });
    await expect(
      medium.getByText(mediumArabic, { exact: true })
    ).toBeInViewport({ ratio: 1 });
    await expect(
      medium.getByText(mediumTranslation, { exact: true })
    ).toBeInViewport({ ratio: 1 });
    await expect(
      overlay.locator('[data-neighbor="before"] > div')
    ).toBeHidden();
    await audio.evaluate((element) => {
      element.currentTime = 1;
    });
    await expect(first).toBeVisible();
    expect(reads.sort()).toEqual(['/books/indopak', '/books/sahih']);
  });

  test(`Sada layouts and playback in ${mode} mode`, async ({ page }, info) => {
    info.setTimeout(60_000);
    const mobile = info.project.name === 'mobile';
    const light = mode === 'light';
    await sadaSession(page);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.goto('/sada', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${mode}\\b`));

    const sada = page.getByRole('main', { name: 'Sada' });
    const header = page.getByRole('banner');
    const headerSearch = header.getByPlaceholder('Search Muminbook');
    const focusBorder = light ? 'rgb(73, 106, 49)' : 'rgb(154, 185, 119)';
    await expect(header).toHaveCSS('background-image', /linear-gradient/);
    await expect(headerSearch).toHaveCSS('height', '36px');
    await expect(
      header.getByRole('button', { name: 'Go to dashboard' })
    ).toBeInViewport();
    if (mobile) {
      await expect(
        header.getByRole('button', { name: 'Window navigation' })
      ).toBeVisible();
      await header.getByRole('button', { name: 'Open search' }).tap();
      await expect(headerSearch).toHaveCSS('border-top-color', focusBorder);
      await expect(
        header.getByRole('button', { name: 'Minimize window' })
      ).toBeHidden();
      await header.getByRole('button', { name: 'Close search' }).tap();
      await expect(
        header.getByRole('button', { name: 'Minimize window' })
      ).toBeInViewport();
    } else {
      await expect(
        header.getByRole('button', { name: 'Features' })
      ).toBeInViewport();
      await expect(header.getByText('Ctrl + k')).toBeVisible();
      await headerSearch.click();
      await expect(headerSearch).toHaveCSS('border-top-color', focusBorder);
      await headerSearch.press('Escape');
    }
    if (mobile) {
      await header.getByRole('button', { name: 'Window navigation' }).tap();
      await page.getByRole('menuitem', { name: 'Features' }).tap();
    } else {
      await header.getByRole('button', { name: 'Features' }).click();
    }
    const appsMenuItem = page.getByRole('menuitem', {
      name: 'Apps',
      exact: true,
    });
    await expect(appsMenuItem).toBeVisible();
    await expect(appsMenuItem.locator('svg')).toHaveCount(0);
    await page.keyboard.press('Escape');
    if (mobile) await page.keyboard.press('Escape');
    await expect(appsMenuItem).toBeHidden();

    const browse = sada.getByRole('region', { name: 'Browse recitations' });
    const now = sada.getByRole('region', { name: 'Now Playing' });
    const search = browse.getByPlaceholder('Search by surah or reciter');
    const recordings = browse.getByRole('list', { name: 'Recordings' });
    const viewSwitcher = sada.getByRole('group', { name: 'Sada view' });
    await expect(sada.getByText('Simulated playback')).toHaveCount(0);
    if (mobile) {
      await expect(viewSwitcher).toBeHidden();
      expect((await browse.boundingBox())?.y).toBe(
        (await sada.boundingBox())?.y
      );
    } else {
      await expect(viewSwitcher).toBeVisible();
    }
    expect(
      await recordings.evaluate((element) => ({
        scrollbar: getComputedStyle(element, '::-webkit-scrollbar').display,
        button: getComputedStyle(element, '::-webkit-scrollbar-button').display,
        thumb: getComputedStyle(element, '::-webkit-scrollbar-thumb')
          .backgroundColor,
      }))
    ).toEqual({
      scrollbar: 'block',
      button: 'none',
      thumb: light ? 'rgb(132, 146, 125)' : 'rgb(104, 116, 102)',
    });
    await expect(browse.locator('.sada-library')).toHaveCSS(
      'border-bottom-width',
      '0px'
    );
    await expect(search).toBeVisible();
    await expect(sada).toHaveCSS(
      'background-color',
      light ? 'rgb(247, 248, 245)' : 'rgb(16, 17, 18)'
    );
    await expect(search).toHaveCSS(
      'background-color',
      light ? 'rgb(255, 255, 255)' : 'rgb(27, 29, 31)'
    );
    await search.click();
    await expect(search).toHaveCSS('border-top-color', focusBorder);
    await search.press('Escape');
    await expectNoOverflow(page);
    await capture(page, info, 'browse');

    await search.fill('alafasy');
    const row = browse.getByRole('button', { name: /Al-Fatihah/ });
    await row.click();
    await expect(row).toHaveAttribute('aria-current', 'true');
    await expect(
      sada.getByRole('button', { name: 'Pause', exact: true })
    ).toBeVisible();
    await expect(row).not.toContainText(/Playing|Paused/);
    const browseDock = sada.locator('footer');
    await expect(browseDock).toHaveAttribute('data-seekable', 'true');
    await expect(
      browseDock.getByRole('slider', { name: 'Playback position' })
    ).toBeHidden();
    await expect(
      browseDock.getByRole('button', { name: 'Show time remaining' })
    ).toBeHidden();
    await expect(
      browseDock.getByRole('button', { name: 'Previous recitation' })
    ).toBeHidden();
    await expect(
      browseDock.getByRole('button', { name: 'Next recitation' })
    ).toBeHidden();
    expect(
      await browseDock.evaluate(
        (dock) => getComputedStyle(dock, '::after').height
      )
    ).toBe('2px');
    await expectNoOverflow(page);
    if (mobile) {
      const mini = sada.getByRole('button', {
        name: /Open Now Playing, Al-Fatihah/,
      });
      await expect(mini).toBeInViewport();
      await sada.getByRole('button', { name: 'Pause', exact: true }).tap();
      await expect(
        sada.getByRole('button', { name: 'Play', exact: true })
      ).toBeVisible();
      await expect(row).not.toContainText('Paused');
      await expect(browse).toBeVisible();
      await capture(page, info, 'mini-controls');
      await mini.tap();
    } else {
      await sada
        .getByRole('group', { name: 'Sada view' })
        .getByRole('button', { name: 'Now Playing' })
        .click();
    }
    await expect(now).toBeVisible();
    await expect(now).toBeFocused();
    await expect(now.getByRole('heading', { name: 'Now Playing' })).toHaveCount(
      0
    );
    await expect(sada).toHaveCSS('background-image', /radial-gradient/);
    await expect(sada).toHaveCSS(
      'background-color',
      light ? 'rgb(250, 251, 248)' : 'rgb(19, 20, 21)'
    );
    await expect(now).toHaveCSS('background-image', 'none');
    await expect(now).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(now.getByText('Al-Fatihah')).toBeVisible();
    await expect(now.getByText(/^(Paused|Playing)$/)).toHaveCount(0);
    const seek = sada.getByRole('slider', { name: 'Playback position' });
    await seek.press('ArrowRight');
    await expect(seek).not.toHaveAttribute('aria-valuenow', '0');
    await expectNoOverflow(page);
    await capture(page, info, 'now-playing');

    const dock = sada.locator('footer');
    await expect(dock).toHaveCSS(
      'backdrop-filter',
      'blur(22px) saturate(1.35)'
    );
    if (!mobile) {
      await sada.getByRole('button', { name: 'Pause', exact: true }).click();
      await page.mouse.move(0, 0);
    }
    await seek.press('Home');
    for (let second = 0; second < 26; second++) await seek.press('ArrowRight');
    await expect(seek).toHaveAttribute('aria-valuenow', '26');
    await seek.evaluate((element) => element.blur());
    const controls = dock.getByRole('group', { name: 'Playback controls' });
    const [dockBox, controlsBox] = await Promise.all([
      dock.boundingBox(),
      controls.boundingBox(),
    ]);
    expect(
      Math.abs(
        dockBox!.x +
          dockBox!.width / 2 -
          (controlsBox!.x + controlsBox!.width / 2)
      )
    ).toBeLessThan(2);
    if (process.platform === 'linux') {
      await expect(
        page.getByRole('tooltip', { name: 'Play', exact: true })
      ).toBeHidden();
      await expect(dock).toHaveScreenshot(`sada-playback-dock-${mode}.png`);
    }

    const queue = sada.getByRole('button', {
      name: 'Recitation list',
      exact: true,
    });
    await expect(queue).toBeInViewport();
    await expect(queue).toHaveText('');
    const repeatOff = sada.getByRole('button', { name: 'No repeat' });
    await expect(repeatOff).toHaveText('');
    await expect(repeatOff.locator('[data-crossed-out]')).toBeVisible();
    if (!mobile) {
      await repeatOff.hover();
      await expect(
        page.getByRole('tooltip', { name: 'No repeat' })
      ).toBeVisible();
    }
    await queue.press('Enter');
    const sheet = page.getByRole('dialog', { name: 'Recitation list' });
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveCSS('background-image', /linear-gradient/);
    await expect(sheet).toHaveCSS(
      'color',
      light ? 'rgb(32, 39, 30)' : 'rgb(245, 245, 239)'
    );
    await expect(
      sheet.getByRole('button', { name: /Al-Fatihah/ }).first()
    ).toBeInViewport();
    const upcoming = sheet.getByRole('list', { name: 'Recitations' });
    await expect(sheet.getByPlaceholder('Search recitations')).toBeInViewport();
    await expect(sheet).toHaveAccessibleDescription('');
    await expect(
      upcoming.getByText('Mishary Rashid Alafasy', { exact: true }).first()
    ).toBeInViewport();
    await expect(upcoming.getByRole('listitem').first()).toHaveAttribute(
      'aria-setsize',
      '114'
    );
    expect(await upcoming.getByRole('listitem').count()).toBeLessThan(30);
    await expect(
      sheet.getByRole('heading', { name: 'Recitation list' })
    ).toHaveCSS('position', 'absolute');
    await sheet.getByRole('button', { name: 'No repeat' }).press('Enter');
    await expect(sheet.getByRole('button', { name: 'Repeat all' })).toHaveText(
      ''
    );
    await sheet.getByRole('button', { name: 'Shuffle off' }).press('Enter');
    await expect(
      sheet.getByRole('button', { name: 'Shuffle on' })
    ).toHaveAttribute('aria-pressed', 'true');
    await capture(page, info, 'queue');

    if (mobile) {
      await expect(page).toHaveURL(/(?:[?&])list=1(?:&|$)/);
      await page.goBack();
      await expect(sheet).toBeHidden();
      await page.goForward();
      await expect(sheet).toBeVisible();
      await page.goBack();
    } else
      await sheet
        .getByRole('button', { name: 'Close recitation list' })
        .press('Escape');
    await expect(sheet).toBeHidden();
    await expect(now).toBeVisible();
    await expect(queue).toBeFocused();
    if (!mobile) await expect(queue).toHaveCSS('outline-style', 'solid');

    if (mobile) await queue.tap();
    else await queue.click();
    await expect(sheet).toBeVisible();
    const closeQueue = sheet.getByRole('button', {
      name: 'Close recitation list',
    });
    if (mobile) await closeQueue.tap();
    else await closeQueue.click();
    await expect(sheet).toBeHidden();
    await expect(queue).toBeFocused();
    await expect(queue).not.toHaveCSS('outline-style', 'solid');

    await sada.getByRole('button', { name: 'Repeat all' }).click();
    await expect(sada.getByRole('button', { name: 'Repeat one' })).toHaveText(
      ''
    );
    await sada.getByRole('button', { name: 'Repeat one' }).click();
    await expect(repeatOff.locator('[data-crossed-out]')).toBeVisible();
    await sada.getByRole('button', { name: 'Shuffle on' }).click();
    await expect(
      sada
        .getByRole('button', { name: 'Shuffle off' })
        .locator('[data-crossed-out]')
    ).toBeVisible();
    if (mobile) {
      await now.getByRole('button', { name: 'Browse' }).tap();
    } else {
      await sada
        .getByRole('group', { name: 'Sada view' })
        .getByRole('button', { name: 'Browse' })
        .click();
    }
    await expect(search).toHaveValue('alafasy');
    const lastRow = browse.getByRole('button', { name: /^An-Nas\s/ });
    await recordings.evaluate((element) =>
      element.scrollTo(0, element.scrollHeight)
    );
    await expect(lastRow).toBeInViewport();
    await expect(search).toBeInViewport();
    expect(await browse.evaluate((element) => element.scrollTop)).toBe(0);
    const dockTop = await sada
      .locator('footer')
      .evaluate((element) => element.getBoundingClientRect().top);
    const lastRowBottom = await lastRow.evaluate(
      (element) => element.getBoundingClientRect().bottom
    );
    expect(lastRowBottom).toBeLessThanOrEqual(dockTop + 1);

    const scroll = await recordings.evaluate((element) => {
      element.scrollTop = Math.round(
        (element.scrollHeight - element.clientHeight) / 2
      );
      return element.scrollTop;
    });
    await sada
      .getByRole('button', { name: /Open Now Playing, Al-Fatihah/ })
      .click();
    await expect(now).toBeVisible();
    await page.goBack();
    await expect(browse).toBeVisible();
    await expect
      .poll(() => recordings.evaluate((element) => element.scrollTop))
      .toBe(scroll);

    await page.getByRole('button', { name: 'Toggle Dark Mode' }).click();
    await expect(sada).toHaveCSS(
      'background-color',
      light ? 'rgb(16, 17, 18)' : 'rgb(247, 248, 245)'
    );
    await expect(search).toHaveValue('alafasy');
    await recordings.evaluate((element) => element.scrollTo(0, 0));
    await expect(row).toHaveAttribute('aria-current', 'true');
  });
}

test('a buffering recording shows a spinner in its icon position', async ({
  page,
}, info) => {
  await sadaSession(page);
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    info.project.name === 'mobile' ? 'light' : 'dark'
  );
  await page.goto('/sada', { waitUntil: 'domcontentloaded' });
  const browse = page.getByRole('region', { name: 'Browse recitations' });
  const row = browse.getByRole('button', { name: /Al-Fatihah.*Alafasy/ });
  await expect(row).toBeVisible();

  let release = () => {};
  const loading = new Promise<void>((resolve) => {
    release = resolve;
  });
  const sendMedia = recitationMedia(90);
  let fail = true;
  await page.route(isSadaMedia, async (route) => {
    await loading;
    if (fail) return route.abort('failed');
    return sendMedia(route);
  });
  await row.press('Enter');

  const icon = row.locator('.sada-track-number');
  const spinner = icon.locator('[data-sada-track-loading]');
  await expect(row).toHaveAttribute('aria-busy', 'true');
  await expect(spinner).toBeVisible();
  await expect(icon.locator('svg')).toHaveCount(0);
  await expect(row).not.toContainText('Loading');
  await capture(page, info, 'buffering-recording');
  await page
    .getByRole('button', { name: 'Open Now Playing, Al-Fatihah' })
    .click();
  const now = page.getByRole('region', { name: 'Now Playing' });
  await expect(now.getByText('Al-Fatihah', { exact: true })).toBeVisible();
  await expect(
    now.getByText('Mishary Rashid Alafasy', { exact: true })
  ).toBeVisible();
  await expect(now.getByText('Loading', { exact: true })).toHaveCount(0);
  await page.goBack();

  release();
  await expect(row).toContainText('Unavailable');
  fail = false;
  await row.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Pause', exact: true })
  ).toBeVisible();
  await expect(row).not.toHaveAttribute('aria-busy');
  await expect(spinner).toHaveCount(0);
  await expect(icon.locator('svg')).toBeVisible();
  await expect(row).toHaveAttribute('aria-current', 'true');
});

test('the window bar scrolls to the selected tab without pinning it', async ({
  page,
}, info) => {
  await sadaSession(page, {
    '/windows': Array.from({ length: 4 }, (_, index) => ({
      _id: `window-${index}`,
      type: 'Suhuf',
      typeId: { _id: `study-${index}`, title: `Study ${index}` },
    })),
    '/suhuf/study-0': {
      _id: 'study-0',
      title: 'Study 0',
      config: {
        panels: [{ direction: 'left', active: true, fileType: 'none' }],
      },
    },
    '/books/quran-structure': {},
    '/books/surahs': [],
    '/books/juz': [],
  });
  await page.addInitScript(() => {
    const style = document.createElement('style');
    style.textContent = '[aria-label="Open windows"] { max-width: 240px; }';
    document.addEventListener('DOMContentLoaded', () => {
      document.head.append(style);
    });
  });
  await page.goto('/sada', { waitUntil: 'domcontentloaded' });
  const bar = page.getByRole('navigation', { name: 'Open windows' });
  const tabs = bar.locator('[data-window-tab]');
  const active = bar.locator('[data-window-tab][data-active]');
  const sada = bar.getByRole('button', { name: 'Sada', exact: true });
  const study = bar.getByRole('button', { name: 'Study 0', exact: true });
  await expect(tabs).toHaveCount(5);
  await expect(sada).toHaveAttribute('aria-current', 'page');
  await expect(active).toBeInViewport({ ratio: 0.9 });
  await expect(study).not.toBeInViewport();

  await bar.evaluate((element) => element.scrollTo(0, 0));
  await expect(sada).not.toBeInViewport();
  await expect(study).toBeInViewport({ ratio: 0.9 });
  await study.click();
  await expect(page).toHaveURL('/suhuf/study-0');
  await expect(study).toHaveAttribute('aria-current', 'page');

  await page.goBack();
  await expect(sada).toHaveAttribute('aria-current', 'page');
  await expect(active).toBeInViewport({ ratio: 0.9 });
  await expect(study).not.toBeInViewport();
  await capture(bar, info, 'selected-sada-tab');

  await page.goForward();
  await expect(study).toHaveAttribute('aria-current', 'page');
  await expect(active).toBeInViewport({ ratio: 0.9 });
  await expect(sada).not.toBeInViewport();
  await capture(bar, info, 'selected-suhuf-tab');
});

test('window close confirmations use the foreground app from the header and tab bar', async ({
  page,
}, info) => {
  const dark = info.project.name === 'mobile';
  const windows = [
    {
      _id: 'study-window',
      type: 'Suhuf',
      typeId: { _id: 'study', title: 'Study notes' },
    },
  ];
  const saved = await sadaSession(page, {
    '/windows': windows,
    '/suhuf/study': {
      ...windows[0].typeId,
      config: {
        panels: [{ direction: 'left', active: true, fileType: 'none' }],
      },
    },
    '/books/quran-structure': {},
    '/books/surahs': [],
    '/books/juz': [],
  });
  await page.route('http://localhost:4005/windows/study-window', (route) => {
    expect(route.request().method()).toBe('DELETE');
    windows.pop();
    return route.fulfill({ json: { message: 'Window deleted' } });
  });
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    dark ? 'dark' : 'light'
  );
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Sada', exact: true }).click();
  await expect(page).toHaveURL('/sada');

  const headerClose = page
    .getByRole('banner')
    .getByRole('button', { name: 'Close window' });
  const bar = page.getByRole('navigation', { name: 'Open windows' });
  const study = bar.getByRole('button', { name: 'Study notes' });
  const sada = bar.getByRole('button', { name: 'Sada', exact: true });
  const dialog = page.getByRole('dialog');

  await headerClose.click();
  await expect(dialog.getByText('Close Sada?', { exact: true })).toBeVisible();
  await expect(dialog).toHaveCSS('background-image', /linear-gradient/);
  await capture(dialog, info, 'sada-close-confirmation');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL('/sada');
  if (info.project.name === 'desktop') {
    await expect(headerClose).toBeFocused();
    await expect(headerClose.and(page.locator(':focus-visible'))).toHaveCount(
      0
    );

    await page.keyboard.press('Enter');
    await expect(
      dialog.getByText('Close Sada?', { exact: true })
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(headerClose.and(page.locator(':focus-visible'))).toBeFocused();
  }

  await bar.getByRole('button', { name: 'Delete window' }).click();
  await expect(
    dialog.getByText('Delete Study notes and its saved workspace?')
  ).toBeVisible();
  await expect(dialog).toHaveCSS('background-image', /linear-gradient/);
  await dialog.getByRole('button', { name: 'No', exact: true }).click();
  await expect(windows).toHaveLength(1);
  await expect(dialog).toBeHidden();

  await study.click();
  await expect(study).toHaveAttribute('aria-current', 'page');
  await bar.getByRole('button', { name: 'Close window' }).click();
  await expect(dialog.getByText('Close Sada?', { exact: true })).toBeVisible();
  const suhufSurface = dark ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)';
  await expect(dialog).toHaveCSS('background-color', suhufSurface);
  await expect(dialog).toHaveCSS('background-image', 'none');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(sada).toHaveCount(0);
  await expect.poll(saved).toMatchObject({ open: false });
  await expect(page).toHaveURL('/suhuf/study');

  await headerClose.click();
  await expect(
    dialog.getByText('Delete window?', { exact: true })
  ).toBeVisible();
  await expect(dialog).toHaveCSS('background-color', suhufSurface);
  await capture(dialog, info, 'suhuf-close-confirmation');
  await dialog.getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page).toHaveURL('/dashboard');
  await expect(study).toHaveCount(0);
});

test('Sada preserves playback on minimize and clears it on close', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop');
  await sadaSession(page);
  await page.goto('/dashboard?from=sada#previous', {
    waitUntil: 'domcontentloaded',
  });
  await page.getByRole('button', { name: 'Sada', exact: true }).click();
  const browse = page.getByRole('region', { name: 'Browse recitations' });
  const row = browse.getByRole('button', { name: /Al-Fatihah.*Alafasy/ });
  const pause = page
    .getByRole('main', { name: 'Sada' })
    .getByRole('button', { name: 'Pause', exact: true });
  await row.click();
  await expect(pause).toBeVisible();
  await page.getByRole('button', { name: 'Minimize window' }).click();
  await expect(page).toHaveURL('/dashboard?from=sada#previous');
  const tab = page
    .getByRole('navigation', { name: 'Open windows' })
    .getByRole('button', { name: 'Sada', exact: true });
  await expect(tab).not.toHaveAttribute('aria-current', 'page');
  await tab.click();
  await expect(page).toHaveURL('/sada');
  await expect(tab).toHaveAttribute('aria-current', 'page');
  await expect(row).toHaveAttribute('aria-current', 'true');
  await expect(pause).toBeVisible();
  const headerClose = page
    .getByRole('banner')
    .getByRole('button', { name: 'Close window' });
  await headerClose.hover();
  const playbackTrigger = page.getByRole('button', {
    name: 'Playback controls for Sada',
  });
  await expect(playbackTrigger).toHaveAttribute('aria-expanded', 'false');
  await tab.hover();
  await expect(playbackTrigger).toHaveAttribute('aria-expanded', 'true');
  const tabSeek = page
    .getByRole('dialog', { name: 'Al-Fatihah' })
    .getByRole('slider', { name: 'Playback position' });
  await expect(tabSeek).toBeVisible();
  await expect
    .poll(async () => Number(await tabSeek.getAttribute('aria-valuenow')))
    .toBeGreaterThan(0);
  await headerClose.click();
  const dialog = page.getByRole('dialog').filter({
    hasText: 'Close Sada?',
  });
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL('/dashboard?from=sada#previous');
  await expect(tab).toHaveCount(0);

  await page.getByRole('button', { name: 'Sada', exact: true }).click();
  await expect(row).toBeVisible();
  await expect(row).not.toHaveAttribute('aria-current', 'true');
  await expect(pause).toHaveCount(0);
});

test('Sada opens its shared window and tab while restoring a saved view', async ({
  page,
}, info) => {
  await sadaSession(page);
  const dark = info.project.name === 'mobile';
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    dark ? 'dark' : 'light'
  );
  const workspace = Promise.withResolvers<void>();
  let initialRead = true;
  await page.route('http://localhost:4005/windows/sada', async (route) => {
    if (!initialRead || route.request().method() !== 'GET')
      return route.fallback();
    initialRead = false;
    await workspace.promise;
    await route.fulfill({
      json: {
        open: false,
        view: 'now-playing',
        category: 'Surahs',
        reciter: '',
        search: '',
      },
    });
  });

  try {
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Sada', exact: true }).click();
    await expect(page).toHaveURL('/sada');
    const bar = page.getByRole('navigation', { name: 'Open windows' });
    const tab = bar.locator('[data-window-tab]');
    const trigger = tab.getByRole('button', { name: 'Sada', exact: true });
    await expect(trigger).toHaveAttribute('aria-current', 'page');
    await expect(trigger).toBeDisabled();
    await expect(tab).toHaveAttribute('data-window-pending', 'opening');
    await expect(tab.locator('[data-window-tab-loading]')).toBeVisible();

    const loader = page.getByRole('status', { name: 'Loading Sada' });
    const frame = page.locator('[data-window-frame]');
    await expect(loader).toBeVisible();
    await expect(loader.locator('svg[data-sada-loading-wave]')).toHaveCSS(
      'color',
      dark ? 'rgb(245, 245, 239)' : 'rgb(32, 39, 30)'
    );
    await expect(loader.locator('[data-loading-ring]')).toHaveCSS(
      'color',
      dark ? 'rgb(213, 237, 179)' : 'rgb(69, 104, 44)'
    );
    await expect(loader.locator('[data-sada-mark]')).toHaveCount(0);
    const frameBox = (await frame.boundingBox())!;
    const headerBox = (await frame.getByRole('banner').boundingBox())!;
    const loaderBox = (await loader.boundingBox())!;
    expect(Math.abs(loaderBox.x - frameBox.x)).toBeLessThan(1);
    expect(Math.abs(loaderBox.y - headerBox.y - headerBox.height)).toBeLessThan(
      1
    );
    expect(Math.abs(loaderBox.width - frameBox.width)).toBeLessThan(1);
    expect(
      Math.abs(loaderBox.y + loaderBox.height - frameBox.y - frameBox.height)
    ).toBeLessThan(1);
    await capture(page, info, 'opening-sada');

    workspace.resolve();
    await expect(page).toHaveURL('/sada?view=now-playing');
    await expect(
      page.getByRole('region', { name: 'Now Playing' })
    ).toBeVisible();
    await expect(trigger).toBeEnabled();
    await expect(tab.locator('[data-window-tab-loading]')).toHaveCount(0);
    await expect(loader).toHaveCount(0);
  } finally {
    workspace.resolve();
  }
});

test('UI Studio widgets share their sample session', async ({ page }, info) => {
  await sadaSession(page);
  await page.goto('/admin/ui-studio', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Search the studio').fill('Sada widgets');
  const vertical = page.getByRole('region', {
    name: 'vertical playback widget',
  });
  const horizontal = page.getByRole('region', {
    name: 'horizontal playback widget',
  });
  const card = page.getByRole('region', { name: 'card playback widget' });
  const widgets = page.getByRole('group', { name: 'Sada widget previews' });
  for (const widget of [vertical, horizontal, card]) {
    await expect(widget).toHaveCSS('color', 'rgb(32, 39, 30)');
    await expect(widget).toHaveCSS('background-image', /linear-gradient/);
  }
  await capture(widgets, info, 'white-widgets');
  await vertical.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(
    horizontal.getByRole('button', { name: 'Pause', exact: true })
  ).toBeVisible();
  await expect(
    card.getByRole('button', { name: 'Pause', exact: true })
  ).toBeVisible();
  await card.getByRole('button', { name: 'Pause', exact: true }).click();
  await horizontal
    .getByRole('slider', { name: 'Playback position' })
    .press('ArrowRight');
  await expect(
    vertical.getByRole('slider', { name: 'Playback position' })
  ).toHaveAttribute('aria-valuenow', '9');
  const horizontalSlider = horizontal.getByRole('slider', {
    name: 'Playback position',
  });
  const track = horizontal.locator('[data-scope="slider"][data-part="track"]');
  await track.click({
    position: { x: (await track.boundingBox())!.width / 2, y: 2 },
  });
  const soughtPosition =
    (await horizontalSlider.getAttribute('aria-valuenow'))!;
  expect(Number(soughtPosition)).toBeGreaterThan(9);
  await expect(
    vertical.getByRole('slider', { name: 'Playback position' })
  ).toHaveAttribute('aria-valuenow', soughtPosition);
  await horizontalSlider.press('Home');
  for (let second = 0; second < 9; second++)
    await horizontalSlider.press('ArrowRight');
  await page.getByRole('button', { name: 'Toggle Dark Mode' }).click();
  for (const widget of [vertical, horizontal, card]) {
    await expect(widget).toHaveCSS('color', 'rgb(245, 245, 239)');
    await expect(widget).toHaveCSS('background-image', /linear-gradient/);
    await expect(
      widget.getByRole('slider', { name: 'Playback position' })
    ).toHaveAttribute('aria-valuenow', '9');
  }
  await capture(widgets, info, 'black-widgets');
  await card.getByRole('button', { name: 'Open Sada' }).click();
  await expect(
    page.getByRole('region', { name: 'Now Playing' }).getByText('Al-Ikhlas')
  ).toBeVisible();
});
test('UI Studio previews the Suhuf playback styling in both themes', async ({
  page,
}, info) => {
  await sadaSession(page);
  await page.addInitScript(() =>
    localStorage.setItem('chakra-ui-color-mode', 'light')
  );
  await page.goto('/admin/ui-studio', { waitUntil: 'domcontentloaded' });
  await page
    .getByPlaceholder('Search the studio')
    .fill('Suhuf recitation controls');
  const widget = page.getByRole('region', { name: 'rail playback widget' });
  await expect(widget.getByRole('button', { name: 'Open Sada' })).toHaveCount(
    0
  );
  await expect(
    widget.getByRole('button', { name: 'Play', exact: true })
  ).toHaveCSS('color', 'rgb(22, 101, 97)');
  await capture(widget, info, 'suhuf-rail-light');
  await page.getByRole('button', { name: 'Toggle Dark Mode' }).click();
  await expect(
    widget.getByRole('button', { name: 'Play', exact: true })
  ).toHaveCSS('color', 'rgb(151, 237, 230)');
  await capture(widget, info, 'suhuf-rail-dark');
});

test('opens and closes the recitation list from a direct link', async ({
  page,
}) => {
  await sadaSession(page);
  await page.goto('/sada?list=1', { waitUntil: 'domcontentloaded' });
  const queue = page.getByRole('dialog', { name: 'Recitation list' });
  await expect(
    queue.getByRole('button', { name: /Al-Fatihah.*Mishary/ })
  ).toBeVisible();
  await expect(queue.locator('[aria-current=true]')).toHaveCount(0);
  await queue.getByRole('button', { name: 'Close recitation list' }).click();
  await expect(queue).toBeHidden();
  await expect(page).toHaveURL('/sada');
});

test('retries a temporary recording request while leaving Now Playing', async ({
  page,
  hasTouch,
}) => {
  await sadaSession(page);
  const release = Promise.withResolvers<void>();
  let requests = 0;
  await page.route('**/books/quran-recitations/7/82', async (route) => {
    requests++;
    if (requests === 1) {
      await release.promise;
      return route.fulfill({
        status: 503,
        json: { message: 'Temporarily unavailable' },
      });
    }
    await route.fallback();
  });
  await page.goto('/sada?list=1', { waitUntil: 'domcontentloaded' });
  const list = page.getByRole('dialog', { name: 'Recitation list' });
  await list.getByPlaceholder('Search recitations').fill('082');
  await list.getByRole('button', { name: /Al-Infitar.*Mishary/ }).click();
  await list.getByRole('button', { name: 'Close recitation list' }).click();
  await expect(page).toHaveURL('/sada');
  await page
    .getByRole('button', { name: 'Open Now Playing, Al-Infitar' })
    .click();
  const now = page.getByRole('region', { name: 'Now Playing' });
  await expect(
    now.getByRole('status', { name: 'Loading recitation text' })
  ).toBeVisible();
  const browse = hasTouch
    ? now
    : page.getByRole('group', { name: 'Sada view' });
  await browse.getByRole('button', { name: 'Browse', exact: true }).click();
  await expect(now).toBeHidden();
  release.resolve();
  await expect(
    page
      .getByRole('main', { name: 'Sada' })
      .getByRole('button', { name: 'Pause', exact: true })
  ).toBeVisible();
  expect(requests).toBe(2);
});

test('alerts at five window tabs before opening Sada or a new Suhuf', async ({
  page,
}) => {
  await sadaSession(page, {
    '/windows': Array.from({ length: 5 }, (_, index) => ({
      _id: `window-${index}`,
      type: 'Suhuf',
      typeId: { _id: `study-${index}`, title: `Study ${index + 1}` },
    })),
  });
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  await expect(
    page
      .getByRole('navigation', { name: 'Open windows' })
      .getByRole('button', { name: 'Study 5', exact: true })
  ).toHaveCount(1);
  for (const app of ['Sada', 'Suhuf']) {
    await page.getByRole('button', { name: app, exact: true }).click();
    const alert = page.getByText(
      'You can open up to 5 windows. Close one to open another.'
    );
    await expect(alert).toBeVisible();
    await expect(page).toHaveURL('/dashboard');
    await expect(alert).toBeHidden();
  }
  await page.goto('/sada?view=now-playing', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL('/dashboard');
  await expect(
    page
      .getByRole('navigation', { name: 'Open windows' })
      .getByRole('button', { name: 'Sada', exact: true })
  ).toHaveCount(0);
});

test('keeps earlier recitations selectable and preserves playlist order', async ({
  page,
}, info) => {
  await sadaSession(page);
  await page.goto('/sada', { waitUntil: 'domcontentloaded' });
  const browse = page.getByRole('region', { name: 'Browse recitations' });
  await browse.getByRole('button', { name: 'Reciters', exact: true }).click();
  await browse
    .getByRole('button', { name: 'Maher Al-Muaiqly', exact: true })
    .click();
  const recordings = browse.getByRole('list', { name: 'Recordings' });
  await browse
    .getByPlaceholder('Search by surah', { exact: true })
    .fill('Al-Fatihah');
  const first = recordings.getByRole('button', {
    name: /Al-Fatihah.*Maher Al-Muaiqly/,
  });
  await expect(recordings.getByRole('button')).toHaveCount(1);
  await first.click();
  await page
    .getByRole('button', { name: 'Open Now Playing, Al-Fatihah' })
    .click();
  const now = page.getByRole('region', { name: 'Now Playing' });
  await expect(now).toBeVisible();
  const upNext = page.getByRole('button', {
    name: 'Recitation list',
    exact: true,
  });
  await upNext.click();
  const sheet = page.getByRole('dialog', { name: 'Recitation list' });
  await expect(sheet).toHaveAccessibleDescription('');
  const queue = sheet.getByRole('list', { name: 'Recitations' });
  await expect(
    queue.getByText('Maher Al-Muaiqly', { exact: true }).first()
  ).toBeInViewport();
  await expect(queue.getByRole('listitem').first()).toHaveAttribute(
    'aria-setsize',
    '114'
  );
  const search = sheet.getByPlaceholder('Search recitations');
  const searchPosition = (await search.boundingBox())?.y;
  await search.fill('no matching recitation');
  await expect(sheet.getByRole('status')).toHaveText(
    'No matching recitations.'
  );
  await search.fill('Maher Al-Muaiqly');
  await expect(queue.getByRole('listitem').first()).toHaveAttribute(
    'aria-setsize',
    '114'
  );
  await search.fill('002');
  await expect(queue.getByRole('button')).toHaveCount(1);
  expect((await search.boundingBox())?.y).toBe(searchPosition);
  const next = queue.getByRole('button', {
    name: /Al-Baqarah.*Maher Al-Muaiqly/,
  });
  await next.click();
  await expect(next).toHaveAttribute('aria-current', 'true');
  await search.fill('Al-Baqarah');
  await expect(next).toHaveAttribute('aria-current', 'true');
  await search.clear();
  await sheet.getByRole('button', { name: 'Shuffle off' }).click();
  await expect(queue.getByRole('button').first()).toHaveText(/Al-Fatihah/);
  await queue.getByRole('button').first().click();
  await expect(queue.getByRole('button').first()).toHaveAttribute(
    'aria-current',
    'true'
  );
  await queue.getByRole('button', { name: /Al-Baqarah.*Maher/ }).click();
  await capture(sheet, info, 'reciter-list');
  await sheet.getByRole('button', { name: 'Close recitation list' }).click();
  await expect(now.getByText('Al-Baqarah')).toBeVisible();
  if (info.project.name === 'mobile') {
    await now.getByRole('button', { name: 'Browse', exact: true }).click();
  } else {
    await page
      .getByRole('group', { name: 'Sada view' })
      .getByRole('button', { name: 'Browse', exact: true })
      .click();
  }
  await browse.getByRole('button', { name: 'Playlists', exact: true }).click();
  await capture(page, info, 'playlists');
  await browse.getByRole('button', { name: /The last three Surahs/ }).click();
  await expect(sheet).toHaveAccessibleDescription('');
  await expect(search).toHaveValue('');
  await expect(sheet.locator('[aria-current=true]')).toHaveCount(0);
  const rows = sheet.locator('.sada-track');
  await expect(rows).toHaveText([/Al-Ikhlas/, /Al-Falaq/, /An-Nas/]);
  await sheet.getByRole('button', { name: /^An-Nas/ }).click();
  await expect(sheet.getByRole('button', { name: /^An-Nas/ })).toHaveAttribute(
    'aria-current',
    'true'
  );
  await expect(rows).toHaveText([/Al-Ikhlas/, /Al-Falaq/, /An-Nas/]);
});

test('UI Studio can retry a simulated unavailable recitation', async ({
  page,
}) => {
  await sadaSession(page);
  await page.goto('/admin/ui-studio', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Search the studio').fill('Sada window');
  await page.getByLabel('Playback sample').selectOption('failed');
  const sada = page.getByRole('main', { name: 'Sada' });
  await expect(sada.getByRole('status')).toHaveText('Unavailable');
  await expect(
    sada.getByRole('slider', { name: 'Playback position' })
  ).toHaveCount(0);
  await sada.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(
    sada.getByRole('button', { name: 'Pause', exact: true })
  ).toBeVisible();
  await expect(sada.getByRole('status')).toHaveCount(0);
  await expect(
    sada.getByRole('slider', { name: 'Playback position' })
  ).toHaveAttribute('aria-valuenow', '8');
});
async function expectSadaMark(container: Locator, color: string) {
  const mark = container.locator('svg[data-sada-mark]');
  await expect(mark).toBeInViewport();
  await expect(mark).toHaveCSS('color', color);
  await expect(mark.locator('path[fill^="url("]')).toHaveCount(4);
  await expect(mark.locator('stop[stop-opacity="0.37"]')).toHaveCSS(
    'stop-color',
    color
  );
}

for (const mode of ['light', 'dark'] as const) {
  test(`the Sada SVG keeps its gradients in ${mode} mode`, async ({
    page,
  }, info) => {
    await sadaSession(page);
    const mobile = info.project.name === 'mobile';
    const dark = mode === 'dark';
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });

    const tile = page.getByRole('main').locator('[data-dashboard-card="sada"]');
    await tile.scrollIntoViewIfNeeded();
    await expectSadaMark(
      tile,
      dark ? 'rgb(213, 237, 179)' : 'rgb(69, 104, 44)'
    );
    await capture(tile, info, 'dashboard-tile');

    await page
      .getByRole('banner')
      .getByRole('button', { name: 'Features' })
      .click();
    const menuApps = page.getByRole('menuitem', { name: 'Apps', exact: true });
    await menuApps.click();
    const appsTile = page.getByRole('button', {
      name: 'Open Sada',
      exact: true,
    });
    const monochrome = dark ? 'rgb(245, 245, 239)' : 'rgb(27, 29, 31)';
    await appsTile.scrollIntoViewIfNeeded();
    await expectSadaMark(appsTile, monochrome);
    await capture(appsTile, info, 'apps-selector-tile');

    if (mobile) await appsTile.tap();
    else await appsTile.press('Enter');
    await expect(page).toHaveURL('/sada');
    await expect(
      page.getByRole('region', { name: 'Browse recitations' })
    ).toBeVisible();
    const header = page.getByRole('banner');
    const headerMark = header.getByRole('button', { name: 'Go to dashboard' });
    await expectSadaMark(headerMark, monochrome);
    await expectSadaMark(
      page
        .getByRole('navigation', { name: 'Open windows' })
        .getByRole('button', { name: 'Sada', exact: true }),
      monochrome
    );
    await capture(header, info, 'sada-window-header');

    if (!mobile) {
      await header.getByRole('button', { name: 'Features' }).click();
      await expect(menuApps).toBeInViewport();
      await expect(menuApps.locator('svg')).toHaveCount(0);
    }
  });
}

test('all open tabs inherit the foreground window appearance', async ({
  page,
}, info) => {
  const dark = info.project.name === 'desktop';
  const notes = [
    { _id: 'quran', title: 'Quran studies' },
    { _id: 'study', title: 'Untitled Suhuf' },
  ];
  await sadaSession(page, {
    '/windows': notes.map((note) => ({
      _id: `window-${note._id}`,
      type: 'Suhuf',
      typeId: note,
    })),
    '/suhuf/quran': {
      ...notes[0],
      config: {
        panels: [{ direction: 'left', active: true, fileType: 'none' }],
      },
    },
    '/books/quran-structure': {},
    '/books/surahs': [],
    '/books/juz': [],
  });
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    dark ? 'dark' : 'light'
  );
  await page.goto('/dashboard?from=tabs', { waitUntil: 'domcontentloaded' });
  await page
    .getByRole('banner')
    .getByRole('button', { name: 'Features' })
    .click();
  await page.getByRole('menuitem', { name: 'Apps', exact: true }).click();
  await page.getByRole('button', { name: 'Open Sada', exact: true }).click();

  const bar = page.getByRole('navigation', { name: 'Open windows' });
  const sada = bar.getByRole('button', { name: 'Sada', exact: true });
  const suhuf = bar.getByRole('button', { name: 'Quran studies', exact: true });
  const glyphs = bar.locator('[data-window-tab-icon]');
  const tabs = bar.locator('[data-window-tab]');
  const sadaTab = tabs.filter({
    has: page.getByRole('button', { name: 'Sada', exact: true }),
  });
  const suhufTab = tabs.filter({
    has: page.getByRole('button', { name: 'Quran studies', exact: true }),
  });
  await expect(sada).toHaveAttribute('aria-current', 'page');
  await expect(sadaTab.locator('[data-window-tab-action]')).toHaveCount(0);
  await expect(sadaTab).toHaveCSS('padding-inline-end', '0px');
  await expect(suhufTab).toHaveCSS('padding-inline-end', '4px');
  expect(
    await sada.evaluate(
      (button) => button.parentElement!.clientWidth - button.clientWidth
    )
  ).toBe(0);
  if (info.project.name === 'desktop') await sada.hover();
  await expect(page.getByRole('banner')).toHaveCSS(
    'background-image',
    /linear-gradient/
  );
  await expect(glyphs).toHaveCount(3);
  const sadaColor = dark ? 'rgb(213, 237, 179)' : 'rgb(69, 104, 44)';
  const sadaInk = dark ? 'rgb(245, 245, 239)' : 'rgb(32, 39, 30)';
  for (const glyph of await glyphs.all()) {
    await expect(glyph).toHaveCSS('color', sadaColor);
    await expect(glyph).toHaveCSS('background-image', /linear-gradient/);
  }
  for (const tab of await tabs.all()) {
    await expect(tab.locator('[data-window-tab-open]')).toHaveCSS(
      'color',
      sadaInk
    );
  }
  await expect(suhuf.locator('[data-window-tab-icon] > span')).toHaveCSS(
    'mask-image',
    /^url\(/
  );
  await expect(sada.locator('[data-window-tab-icon] svg')).toBeVisible();
  await capture(bar, info, 'foreground-sada-tabs');

  await suhuf.click();
  await expect(page).toHaveURL('/suhuf/quran');
  await expect(suhuf).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('banner')).toHaveCSS('background-image', 'none');
  for (const glyph of await glyphs.all()) {
    await expect(glyph).toHaveCSS('color', 'rgb(39, 166, 159)');
    await expect(glyph).toHaveCSS('background-image', 'none');
  }
  await expect(
    sadaTab.locator('[data-window-tab-action="delete"]')
  ).toHaveCount(1);
  await expect(sadaTab).toHaveCSS('padding-inline-end', '4px');
  await expect(suhufTab).toHaveCSS('padding-inline-end', '4px');
  await expect(sadaTab).toHaveCSS(
    'background-color',
    dark ? 'rgb(24, 24, 24)' : 'rgb(229, 229, 229)'
  );
  await capture(bar, info, 'foreground-suhuf-tabs');

  await page.getByRole('button', { name: 'Minimize window' }).click();
  await expect(page).toHaveURL('/features/apps');
  await expect(sada).not.toHaveAttribute('aria-current', 'page');
  for (const glyph of await glyphs.all()) {
    await expect(glyph).toHaveCSS('color', 'rgb(39, 166, 159)');
    await expect(glyph).toHaveCSS('background-image', 'none');
  }
});

test('Sada restores one saved workspace from both entry points', async ({
  page,
}, info) => {
  info.setTimeout(130_000);
  const saved = await sadaSession(page);
  const live = process.env.MUMINBOOK_LIVE_SADA === '1';
  if (live) await page.unroute(isSadaMedia);
  const title = live ? 'Al-Fatihah' : 'Al-Kahf';
  const mobile = info.project.name === 'mobile';
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  const launchTile = page.getByRole('button', { name: 'Sada', exact: true });
  const bar = page.getByRole('navigation', { name: 'Open windows' });
  const sadaTab = bar.getByRole('button', { name: 'Sada', exact: true });
  await launchTile.click();
  await expect(page).toHaveURL('/sada');

  const browse = page.getByRole('region', { name: 'Browse recitations' });
  const sada = page.getByRole('main', { name: 'Sada' });
  const filter = browse.getByPlaceholder('Search by surah', { exact: true });
  await browse.getByRole('button', { name: 'Reciters', exact: true }).click();
  await browse
    .getByRole('button', { name: 'Mishary Rashid Alafasy', exact: true })
    .click();
  await filter.fill(title);
  const recitation = browse.getByRole('button', {
    name: new RegExp(`${title}.*Alafasy`),
  });
  await recitation.click();
  await sada
    .getByRole('button', { name: `Open Now Playing, ${title}` })
    .click();
  await expect(page).toHaveURL('/sada?view=now-playing');
  await expect.poll(saved).toMatchObject({
    open: true,
    view: 'now-playing',
    category: 'Reciters',
    reciter: '7',
    search: title,
  });
  const pause = sada.getByRole('button', { name: 'Pause', exact: true });
  const play = sada.getByRole('button', { name: 'Play', exact: true });
  const seek = sada.getByRole('slider', { name: 'Playback position' });
  const media = page.locator('audio');
  await expect(media).toHaveAttribute(
    'src',
    `https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/${live ? 1 : 18}.mp3`
  );
  await expect
    .poll(
      () => media.evaluate((element: HTMLAudioElement) => element.currentTime),
      { timeout: 25_000 }
    )
    .toBeGreaterThan(0);
  await pause.click();
  await seek.press('ArrowRight');
  const position = (await seek.getAttribute('aria-valuenow'))!;
  await sada.getByRole('button', { name: 'No repeat' }).click();
  await sada.getByRole('button', { name: 'Repeat all' }).click();
  await sada.getByRole('button', { name: 'Shuffle off' }).click();
  const volume = sada.getByRole('slider', { name: 'Volume' });
  if (!mobile) {
    await volume.press('End');
    await volume.press('ArrowLeft');
    await expect(volume).toHaveAttribute('aria-valuenow', '99');
  }
  await sada.getByRole('button', { name: 'Mute playback' }).click();
  const queue = page.getByRole('dialog', { name: 'Recitation list' });
  const upcoming = queue.getByRole('listitem');
  await sada
    .getByRole('button', { name: 'Recitation list', exact: true })
    .click();
  await expect(upcoming.first()).toBeVisible();
  const order = await upcoming.allInnerTexts();
  await queue.getByRole('button', { name: 'Close recitation list' }).click();

  await page.getByRole('button', { name: 'Minimize window' }).click();
  await expect(page).toHaveURL('/dashboard');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(sadaTab).toHaveCount(1);
  await page
    .getByRole('banner')
    .getByRole('button', { name: 'Features' })
    .click();
  await page.getByRole('menuitem', { name: 'Apps', exact: true }).click();
  await page.getByRole('button', { name: 'Open Sada', exact: true }).click();
  await expect(page).toHaveURL('/sada?view=now-playing');
  await expect(sadaTab).toHaveCount(1);
  await expect(play).toBeVisible();
  await expect(media).toHaveCount(0);
  await expect(seek).toHaveAttribute('aria-valuenow', position);
  await expect(sada.getByRole('button', { name: 'Repeat one' })).toBeVisible();
  await expect(sada.getByRole('button', { name: 'Shuffle on' })).toBeVisible();
  const unmute = sada.getByRole('button', { name: 'Unmute playback' });
  await expect(unmute).toBeVisible();
  if (!mobile) {
    await expect(volume).toHaveAttribute('aria-valuenow', '0');
    await unmute.click();
    await expect(volume).toHaveAttribute('aria-valuenow', '99');
  }
  await sada
    .getByRole('button', { name: 'Recitation list', exact: true })
    .click();
  await expect(upcoming.first()).toBeVisible();
  expect(await upcoming.allInnerTexts()).toEqual(order);
  await queue.getByRole('button', { name: 'Close recitation list' }).click();
  await play.click();
  await expect(pause).toBeVisible();
  await expect
    .poll(() =>
      media.evaluate((element: HTMLAudioElement) => element.currentTime)
    )
    .toBeGreaterThan(Number(position) - 1);
  await pause.click();

  if (mobile) {
    await sada
      .getByRole('region', { name: 'Now Playing' })
      .getByRole('button', { name: 'Browse' })
      .tap();
  } else {
    await sada
      .getByRole('group', { name: 'Sada view' })
      .getByRole('button', { name: 'Browse' })
      .click();
  }
  await expect(filter).toHaveValue(title);
  await expect(
    browse.getByRole('button', { name: 'Reciters', exact: true })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(recitation).toBeVisible();

  await page.getByRole('button', { name: 'Close window', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Close', exact: true })
    .click();
  await expect(page).toHaveURL('/features/apps');
  await expect.poll(saved).toMatchObject({
    open: false,
    view: 'browse',
    category: 'Surahs',
    reciter: '',
    search: '',
  });
  await expect(sadaTab).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() =>
        localStorage.getItem('muminbook-playback-v1:reader:sada')
      )
    )
    .toBeNull();
  await page.getByRole('button', { name: 'Open Sada', exact: true }).click();
  await expect(
    browse.getByPlaceholder('Search by surah or reciter')
  ).toHaveValue('');
  await expect(sada.locator('.sada-dock')).toHaveAttribute(
    'data-active-track',
    'false'
  );
  await expect(sadaTab).toHaveCount(1);
});

test('virtualizes the catalog and reaches the last surah for each reciter', async ({
  page,
}, info) => {
  await sadaSession(page);
  await page.goto('/sada', { waitUntil: 'domcontentloaded' });
  const browse = page.getByRole('region', { name: 'Browse recitations' });
  const recordings = browse.getByRole('list', { name: 'Recordings' });
  const rows = recordings.getByRole('listitem');
  await expect(rows.first()).toHaveAttribute('aria-setsize', '684');
  await expect(
    browse.getByRole('button', { name: /^An-Nas\s.*Alafasy/ })
  ).toHaveCount(0);

  await browse.getByRole('button', { name: 'Reciters', exact: true }).click();
  for (const reciter of [
    'Mishary Rashid Alafasy',
    'Abdul Basit Abdus Samad',
    'Mahmoud Khalil Al-Husary',
    'Muhammad Siddiq Al-Minshawi',
    'Maher Al-Muaiqly',
  ]) {
    await browse.getByRole('button', { name: reciter, exact: true }).click();
    await expect(rows.first()).toHaveAttribute('aria-setsize', '114');
    await expect(rows.first()).toContainText('Al-Fatihah');
    await expect(rows.nth(1)).toContainText('Al-Baqarah');
    await recordings.evaluate(
      (element) => (element.scrollTop = element.scrollHeight)
    );
    await expect(rows.last()).toHaveAttribute('aria-posinset', '114');
    await expect(rows.last()).toContainText('An-Nas');
    await expect(rows.last()).toContainText(reciter);
    await expect(rows.last()).toBeInViewport();
    expect(await rows.count()).toBeLessThan(30);
    await browse.getByRole('button', { name: 'Back to reciters' }).click();
  }

  const reciterSearch = browse.getByPlaceholder('Search reciters');
  await reciterSearch.fill('alafasy');
  await browse
    .getByRole('button', { name: 'Mishary Rashid Alafasy', exact: true })
    .click();
  const recordingSearch = browse.getByPlaceholder('Search by surah', {
    exact: true,
  });
  await expect(recordingSearch).toHaveValue('');
  await capture(page, info, 'reciter-recordings');
  await recordingSearch.fill('Al-Baqarah');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Al-Baqarah');
  await expect(rows.first()).toContainText('Mishary Rashid Alafasy');
  await recordingSearch.fill('not a recording');
  await expect(browse.getByText('No matching recordings.')).toBeVisible();
  await browse.getByRole('button', { name: 'Back to reciters' }).click();
  await expect(reciterSearch).toHaveValue('alafasy');
});

test('selects all matching recitations for a playlist and preserves earlier selections', async ({
  page,
}, info) => {
  await sadaSession(page);
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    info.project.name === 'mobile' ? 'dark' : 'light'
  );
  await page.goto('/sada', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Playlists', exact: true }).click();
  await page
    .getByRole('button', { name: 'Create playlist', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Create playlist' });
  await expect(
    dialog.getByRole('button', { name: 'Select all recitations' })
  ).toBeDisabled();
  await dialog
    .getByRole('textbox', { name: 'Playlist name' })
    .fill('Reciter collection');
  const search = dialog.getByRole('searchbox', { name: 'Find recitations' });
  await search.fill('Al-Ikhlas');
  await dialog.getByRole('checkbox', { name: /Al-Ikhlas.*Basit/ }).check();
  await dialog.getByText('Filters', { exact: true }).click();
  await dialog
    .getByRole('combobox', { name: 'Reciter', exact: true })
    .selectOption('7');
  const style = dialog.getByRole('combobox', { name: 'Recitation style' });
  await style.selectOption('Mujawwad');
  await expect(dialog.getByText('No matching recitations.')).toBeVisible();
  await style.selectOption('Murattal');
  await expect(dialog.getByRole('checkbox')).toHaveCount(1);
  await dialog.getByRole('checkbox', { name: /Al-Ikhlas.*Alafasy/ }).check();
  const surah = dialog.getByRole('combobox', { name: 'Surah', exact: true });
  await surah.selectOption('1');
  await expect(dialog.getByText('No matching recitations.')).toBeVisible();
  await search.clear();
  await expect(
    dialog.getByRole('checkbox', { name: /Al-Fatihah.*Alafasy/ })
  ).toBeVisible();
  await surah.selectOption('');
  await dialog.getByText('Filters applied', { exact: true }).click();
  const selectAll = dialog.getByRole('button', { name: 'Select all matches' });
  await selectAll.click();
  await expect(selectAll).toBeDisabled();
  await expect(dialog.getByText('115 selected')).toBeVisible();
  await capture(dialog, info, 'playlist-select-all-matches');

  const save = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      request.url().endsWith('/windows/sada/playlists')
  );
  await dialog.getByRole('button', { name: 'Save playlist' }).click();
  expect((await save).postDataJSON().trackIds).toEqual([
    '2:112',
    '7:112',
    ...Array.from({ length: 114 }, (_, index) => index + 1)
      .filter((surah) => surah !== 112)
      .map((surah) => `7:${surah}`),
  ]);
  await expect(
    page.getByRole('button', { name: /Reciter collection.*115 recitations/ })
  ).toBeVisible();
});

test('keeps a saved playlist in the chosen order after closing Sada', async ({
  page,
}, info) => {
  await sadaSession(page);
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    info.project.name === 'mobile' ? 'dark' : 'light'
  );
  await page.goto('/sada', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Playlists', exact: true }).click();
  const create = page.getByRole('button', {
    name: 'Create playlist',
    exact: true,
  });
  await create.click();
  const dialog = page.getByRole('dialog', { name: 'Create playlist' });
  await expect(dialog).toHaveCSS('background-image', /linear-gradient/);
  await expect(
    dialog.getByRole('button', { name: 'Save playlist' })
  ).toBeDisabled();
  await dialog
    .getByRole('textbox', { name: 'Playlist name' })
    .fill('Study recitations');
  const search = dialog.getByRole('searchbox', { name: 'Find recitations' });
  await expect(search).toHaveAttribute(
    'placeholder',
    'Search by surah or reciter'
  );
  if (info.project.name === 'mobile') {
    const reciter = dialog
      .getByRole('list', { name: 'Recitations to add' })
      .getByText(/Yasser ad-Dussary.*Beta/)
      .first();
    await expect(reciter).toHaveCSS('white-space', 'nowrap');
    await expect(reciter).toHaveCSS('text-overflow', 'ellipsis');
    await expect
      .poll(() =>
        dialog.evaluate((element) => element.scrollWidth - element.clientWidth)
      )
      .toBe(0);
  }
  await search.fill('Al-Fatihah');
  await dialog.getByRole('checkbox', { name: /Al-Fatihah.*Alafasy/ }).check();
  await search.fill('Al-Ikhlas');
  await dialog.getByRole('checkbox', { name: /Al-Ikhlas.*Alafasy/ }).check();

  const order = dialog.getByRole('list', { name: 'Playlist order' });
  const rows = order.getByRole('listitem');
  await expect(dialog.getByLabel(/^Position \d+$/)).toHaveCount(0);
  await expect(order.getByRole('button')).toHaveCount(2);
  await expect(rows).toHaveText([/Al-Fatihah/, /Al-Ikhlas/]);
  const divider = dialog.getByRole('separator', {
    name: 'Resize playlist lists',
  });
  const matches = dialog.getByRole('list', { name: 'Recitations to add' });
  const initialMatches = (await matches.boundingBox())!.height;
  const initialOrder = (await order.boundingBox())!.height;
  await divider.press('Home');
  await expect(divider).toHaveAttribute('aria-valuenow', '30');
  expect((await matches.boundingBox())!.height).toBeLessThan(initialMatches);
  expect((await order.boundingBox())!.height).toBeGreaterThan(initialOrder);
  await divider.scrollIntoViewIfNeeded();
  const dividerBox = (await divider.boundingBox())!;
  const x = dividerBox.x + dividerBox.width / 2;
  const y = dividerBox.y + dividerBox.height / 2;
  if (info.project.use.hasTouch) {
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: y + 48 }],
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await touch.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 48);
    await page.mouse.up();
  }
  await expect
    .poll(async () => Number(await divider.getAttribute('aria-valuenow')))
    .toBeGreaterThan(30);
  await divider.press('End');
  await expect(divider).toHaveAttribute('aria-valuenow', '70');
  if (info.project.name === 'desktop') {
    await order
      .getByRole('button', { name: 'Drag Al-Ikhlas' })
      .dragTo(rows.first());
  } else {
    const handle = order.getByRole('button', { name: 'Drag Al-Ikhlas' });
    await handle.scrollIntoViewIfNeeded();
    const from = (await handle.boundingBox())!;
    const to = (await rows.first().boundingBox())!;
    const session = await page.context().newCDPSession(page);
    const x = from.x + from.width / 2;
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y: from.y + from.height / 2 }],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: to.y + to.height / 2 }],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await session.detach();
  }
  await expect(rows).toHaveText([/Al-Ikhlas/, /Al-Fatihah/]);
  await capture(page, info, 'create-playlist');

  await dialog.getByRole('button', { name: 'Save playlist' }).click();
  const playlist = page.getByRole('button', {
    name: /Study recitations.*2 recitations/,
  });
  await expect(dialog).toBeHidden();
  await expect(playlist).toBeVisible();
  await page.getByRole('button', { name: 'Close window', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Close', exact: true })
    .click();
  await expect(page).toHaveURL('/dashboard');
  await expect(
    page
      .getByRole('navigation', { name: 'Open windows' })
      .getByRole('button', { name: 'Sada', exact: true })
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Sada', exact: true }).click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Playlists', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Study recitations' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit playlist' });
  const available = edit.getByRole('list', { name: 'Recitations to add' });
  await expect(available.getByRole('listitem').first()).toHaveAttribute(
    'aria-setsize',
    '684'
  );
  expect(await available.getByRole('listitem').count()).toBeLessThan(30);
  await expect(
    edit.getByRole('list', { name: 'Playlist order' }).getByRole('listitem')
  ).toHaveText([/Al-Ikhlas/, /Al-Fatihah/]);
  const handle = edit.getByRole('button', { name: 'Drag Al-Fatihah' });
  await handle.press('ArrowUp');
  await handle.press('ArrowDown');
  await expect(handle).toBeFocused();
  await handle.press('ArrowUp');
  await edit.getByRole('button', { name: 'Save playlist' }).click();
  await expect(edit).toBeHidden();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await playlist.click();
  const list = page.getByRole('dialog', { name: 'Recitation list' });
  await expect(list.locator('.sada-track')).toHaveText([
    /Al-Fatihah/,
    /Al-Ikhlas/,
  ]);
  await list.getByRole('button', { name: /Al-Ikhlas/ }).click();
  await expect(list.getByRole('button', { name: /Al-Ikhlas/ })).toHaveAttribute(
    'aria-current',
    'true'
  );
});

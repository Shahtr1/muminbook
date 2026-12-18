import { expect, test, type Locator } from '@playwright/test';
import type { SadaPerformanceOperation } from '@muminbook/core';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { sadaSession } from '../visual/fixtures/sada-session';

const sampleCount = 5;
const ayahSeconds = 30;
const apiOrigin = 'http://127.0.0.1:4179';
const reciter = 'Mishary Rashid Alafasy';

async function measure(
  trigger: Locator,
  selector: string,
  options: { input?: string; key?: string; hidden?: boolean } = {}
) {
  const event = options.key
    ? 'keydown'
    : options.input === undefined
      ? 'click'
      : 'input';
  const pending = await trigger.page().evaluateHandle(
    ({ selector, event, hidden }) => {
      const result = new Promise<number>((resolve, reject) => {
        let frame = 0;
        const timeout = setTimeout(() => {
          document.removeEventListener(event, start, true);
          cancelAnimationFrame(frame);
          reject(new Error(`Sada benchmark did not reach ${selector}`));
        }, 15_000);
        function start() {
          const beginning = performance.now();
          function observe() {
            const visible = [...document.querySelectorAll(selector)].some(
              (target) => target.checkVisibility()
            );
            if (visible !== hidden) {
              clearTimeout(timeout);
              resolve(Math.round(performance.now() - beginning));
              return;
            }
            frame = requestAnimationFrame(observe);
          }
          frame = requestAnimationFrame(observe);
        }
        document.addEventListener(event, start, { capture: true, once: true });
      });
      void result.catch(() => {});
      return { result };
    },
    { selector, event, hidden: options.hidden ?? false }
  );
  try {
    if (options.input !== undefined) await trigger.fill(options.input);
    else if (options.key) await trigger.press(options.key);
    else await trigger.click();
    return await pending.evaluate(({ result }) => result);
  } finally {
    await pending.dispose();
  }
}

const browse = '[aria-label="Browse recitations"]';
const nowPlaying = '[aria-label="Now Playing"]';
const activeAyah = '[aria-label="Surah 1, ayah 1"]';
const queue = '[aria-label="Recitations"]';
const closeQueue = '[aria-label="Close recitation list"]';
const pause = '[aria-label="Pause"]';
const play = '[aria-label="Play"]';

const surahs = [
  { _id: 'opening', uuid: 1, totalAyat: 7 },
  { _id: 'cow', uuid: 2, totalAyat: 286 },
];
const chapter = (surah: number, count: number) => ({
  audioUrl: `https://download.quranicaudio.com/benchmark/${surah}.wav`,
  timings: Array.from({ length: count }, (_, index) => ({
    ayah: index + 1,
    startMs: index * ayahSeconds * 1000,
    endMs: (index + 1) * ayahSeconds * 1000,
  })),
});
const passages = (english: boolean, offset = 0, count = 7) => ({
  data: Array.from({ length: count }, (_, index) => ({
    uuid: offset + index + 1,
    ayahNumber: index + 1,
    surahId: offset ? 'cow' : 'opening',
    content: {
      text: english ? `Translation sample ${index + 1}` : 'ٱلْحَمْدُ لِلَّهِ',
    },
  })),
});

for (const profile of [
  { name: 'desktop', width: 1440, height: 900, cpuRate: 1 },
  { name: 'mobile', width: 390, height: 844, cpuRate: 4 },
]) {
  test(`Sada playback workflow · ${profile.name} · ${profile.cpuRate}x CPU`, async ({
    page,
    browser,
  }, info) => {
    await page.setViewportSize({
      width: profile.width,
      height: profile.height,
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await sadaSession(
      page,
      {
        '/books/surahs': surahs,
        '/books/indopak': passages(false),
        '/books/sahih': passages(true),
        '/books/quran-recitations/7/1': chapter(1, 7),
        '/books/quran-recitations/7/2': chapter(2, 7),
      },
      apiOrigin,
      7 * ayahSeconds
    );
    await page.route(
      (url) =>
        url.origin === apiOrigin &&
        ['/books/indopak', '/books/sahih'].includes(url.pathname),
      (route) => {
        const url = new URL(route.request().url());
        const english = url.pathname.endsWith('/sahih');
        const offset = Number(url.searchParams.get('afterUuid'));
        return route.fulfill({
          json: passages(
            english,
            offset,
            Number(url.searchParams.get('limit'))
          ),
        });
      }
    );
    const samples: Record<string, number[]> = {};
    const record = (name: SadaPerformanceOperation, value: number) =>
      (samples[name] ??= []).push(value);
    let completed = false;
    try {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', {
        rate: profile.cpuRate,
      });
      await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
      record(
        'windowOpen',
        await measure(
          page.getByRole('button', { name: 'Sada', exact: true }),
          `${browse} [aria-label="Recordings"]`
        )
      );
      const app = page.getByRole('main', { name: 'Sada' });
      const catalog = app.getByRole('region', { name: 'Browse recitations' });
      await catalog
        .getByRole('button', { name: 'Reciters', exact: true })
        .click();
      await catalog.getByRole('button', { name: reciter, exact: true }).click();
      const search = catalog.getByPlaceholder('Search by surah', {
        exact: true,
      });
      record(
        'catalogSearch',
        await measure(search, `${browse} [aria-setsize="1"]`, {
          input: 'Al-Fatihah',
        })
      );
      await search.clear();
      const first = catalog.getByRole('button', { name: /^Al-Fatihah/ });
      record('startPlayback', await measure(first, pause));
      const audio = await page.locator('audio').elementHandle();
      const playing = () =>
        audio!.evaluate((element) => element.isConnected && !element.paused);
      expect(await playing()).toBe(true);
      record(
        'nowPlaying',
        await measure(
          app.getByRole('button', { name: 'Open Now Playing, Al-Fatihah' }),
          '[aria-label^="Surah 1, ayah "]'
        )
      );
      await expect(
        app.getByRole('region', { name: /^Surah 1, ayah / })
      ).toContainText(/Translation sample [1-7]/);
      const seek = app.getByRole('slider', { name: 'Playback position' });
      await audio!.evaluate((element, time) => {
        element.currentTime = time;
      }, ayahSeconds + 2);
      await expect(
        app.getByRole('region', { name: 'Surah 1, ayah 2', exact: true })
      ).toBeVisible();
      const upNext = app.getByRole('button', {
        name: 'Recitation list',
        exact: true,
      });
      const dialog = page.getByRole('dialog', { name: 'Recitation list' });
      const close = dialog.getByRole('button', {
        name: 'Close recitation list',
      });
      for (let index = 0; index < sampleCount; index++) {
        record('queueOpenDuringPlayback', await measure(upNext, queue));
        await expect(page).toHaveURL(/(?:[?&])list=1(?:&|$)/);
        record(
          'queueSearch',
          await measure(
            dialog.getByPlaceholder('Search recitations'),
            `${queue} [aria-setsize="1"]`,
            { input: '002' }
          )
        );
        await expect(
          dialog.getByRole('button', { name: /^Al-Baqarah/ })
        ).toBeVisible();
        record(
          'queueCloseDuringPlayback',
          await measure(close, closeQueue, { hidden: true })
        );
        await expect(upNext).toBeFocused();
        expect(await playing()).toBe(true);
      }
      record('seekToStart', await measure(seek, activeAyah, { key: 'Home' }));
      record(
        'pause',
        await measure(
          app.getByRole('button', { name: 'Pause', exact: true }),
          play
        )
      );
      expect(await playing()).toBe(false);
      record(
        'resume',
        await measure(
          app.getByRole('button', { name: 'Play', exact: true }),
          pause
        )
      );
      expect(await playing()).toBe(true);
      await upNext.click();
      record(
        'queueSelect',
        await measure(
          dialog.getByRole('button', { name: /^Al-Baqarah/ }),
          '[aria-label="Surah 2, ayah 1"]'
        )
      );
      await expect(
        dialog.getByRole('button', { name: /^Al-Baqarah/ })
      ).toHaveAttribute('aria-current', 'true');
      await close.click();
      await expect(app.locator(nowPlaying)).toBeVisible();
      await expect(
        app.getByRole('region', { name: 'Surah 2, ayah 1', exact: true })
      ).toBeVisible();
      const browseAction =
        profile.name === 'mobile'
          ? app
              .getByRole('region', { name: 'Now Playing' })
              .getByRole('button', { name: 'Browse', exact: true })
          : app
              .getByRole('group', { name: 'Sada view' })
              .getByRole('button', { name: 'Browse', exact: true });
      record('returnToBrowse', await measure(browseAction, browse));
      await catalog
        .getByRole('button', { name: 'Playlists', exact: true })
        .click();
      record(
        'playlistEditorOpen',
        await measure(
          catalog.getByRole('button', { name: 'Create playlist', exact: true }),
          '.sada-playlist-tracks'
        )
      );
      const editor = page.getByRole('dialog', { name: 'Create playlist' });
      await editor
        .getByRole('textbox', { name: 'Playlist name' })
        .fill('Benchmark playlist');
      await editor
        .getByRole('searchbox', { name: 'Find recitations' })
        .fill('Al-Fatihah');
      await editor
        .getByRole('checkbox', { name: /Al-Fatihah.*Alafasy/ })
        .check();
      record(
        'playlistSave',
        await measure(
          editor.getByRole('button', { name: 'Save playlist' }),
          '.sada-playlist-tracks',
          { hidden: true }
        )
      );
      await catalog
        .getByRole('button', { name: /^Benchmark playlist/ })
        .click();
      await expect(
        dialog.getByRole('list', { name: 'Recitations' }).getByRole('button')
      ).toHaveText([/Al-Fatihah/]);
      completed = true;
    } finally {
      const timings = Object.fromEntries(
        Object.entries(samples).map(([name, values]) => {
          const sorted = [...values].sort((a, b) => a - b);
          return [
            name,
            {
              samplesMs: values,
              medianMs: sorted[Math.floor((sorted.length - 1) / 2)],
              maxMs: sorted[sorted.length - 1],
            },
          ];
        })
      );
      const report = {
        version: 1,
        workflow: 'sada-playback',
        revision:
          process.env.MUMINBOOK_PERF_REVISION ??
          execFileSync('git', ['rev-parse', 'HEAD'], {
            encoding: 'utf8',
          }).trim(),
        platform: process.platform,
        chromium: browser.version(),
        profile,
        completed,
        timings,
      };
      await writeFile(
        info.outputPath('report.json'),
        JSON.stringify(report, null, 2)
      );
      console.log(JSON.stringify(report));
    }
  });
}

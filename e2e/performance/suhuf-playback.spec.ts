import { expect, test, type Locator } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import {
  benchmarkAudioUrl,
  mockSuhuf,
  nextAudioUrl,
  readerWorkspaces,
} from './suhuf-fixture';

// Pin the data latency so a cold run is comparable across revisions.
const recordingDelay = 350;
const profiles = [
  { name: 'desktop', width: 1440, height: 900, cpuRate: 1 },
  { name: 'mobile', width: 390, height: 844, cpuRate: 4 },
] as const;

for (const profile of profiles) {
  test(`Suhuf playback · ${profile.name}`, async ({
    page,
    baseURL,
    browser,
  }, info) => {
    await page.setViewportSize({
      width: profile.width,
      height: profile.height,
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
    const timings: Record<string, number[]> = {};
    const audio = page.locator('audio');
    const reader = page.getByRole('region', { name: 'Book text' });
    const start = readerWorkspaces[0];
    const text = (uuid: number) =>
      reader
        .locator(`[data-reading-passage-uuid="${uuid}"] [data-reading-text]`)
        .first();
    const sample = async (
      operation: string,
      trigger: Locator,
      check: () => Promise<unknown>,
      target: {
        selector: string;
        text?: string;
        audio?: string;
        paused?: boolean;
      },
      feedback?: { operation: string; selector: string }
    ) => {
      const pending = await page.evaluateHandle(
        ({ target, feedback }) => {
          const result = new Promise<{ ready: number; feedback?: number }>(
            (resolve, reject) => {
              let frame = 0;
              const timeout = setTimeout(() => {
                document.removeEventListener('click', start, true);
                cancelAnimationFrame(frame);
                reject(new Error(`Playback did not reach ${target.selector}`));
              }, 15_000);
              function matches(selector: string, expectedText?: string) {
                return Array.from(document.querySelectorAll(selector)).some(
                  (element) =>
                    element.checkVisibility() &&
                    (expectedText === undefined ||
                      element.textContent === expectedText)
                );
              }
              function start() {
                const began = performance.now();
                let feedbackMs: number | undefined;
                const observe = () => {
                  const elapsed = Math.round(performance.now() - began);
                  if (
                    feedback &&
                    feedbackMs === undefined &&
                    matches(feedback.selector)
                  )
                    feedbackMs = elapsed;
                  const media = document.querySelector('audio');
                  const audioReady =
                    (target.audio === undefined ||
                      media?.src === target.audio) &&
                    (target.paused === undefined ||
                      media?.paused === target.paused);
                  if (matches(target.selector, target.text) && audioReady) {
                    clearTimeout(timeout);
                    resolve({
                      ready: elapsed,
                      feedback: feedback ? (feedbackMs ?? elapsed) : undefined,
                    });
                    return;
                  }
                  frame = requestAnimationFrame(observe);
                };
                frame = requestAnimationFrame(observe);
              }
              document.addEventListener('click', start, {
                once: true,
                capture: true,
              });
            }
          );
          void result.catch(() => {});
          return { result };
        },
        { target, feedback }
      );
      try {
        await trigger.click();
        const result = await pending.evaluate(({ result }) => result);
        await check();
        (timings[operation] ??= []).push(result.ready);
        if (feedback && result.feedback !== undefined)
          (timings[feedback.operation] ??= []).push(result.feedback);
      } finally {
        await pending.dispose();
      }
    };
    let completed = false;
    try {
      for (const surface of ['rail', 'max'] as const) {
        if (surface === 'max') await page.evaluate(() => localStorage.clear());
        await mockSuhuf(page, new URL(baseURL!).origin, { recordingDelay });
        await page.goto(`/suhuf/${start.id}`, {
          waitUntil: 'domcontentloaded',
        });
        if (surface === 'max')
          await page
            .getByRole('button', { name: 'Maximize reading area' })
            .click();
        const controls =
          surface === 'rail'
            ? page.getByRole('region', { name: 'rail playback widget' })
            : page.getByRole('group', { name: 'Maximized reading controls' });
        const root =
          surface === 'rail'
            ? '[aria-label="rail playback widget"]'
            : '[aria-label="Maximized reading controls"]';
        const control = (label: string) =>
          `${root} button[aria-label="${label}"]:enabled`;
        const readyRoot = `${root}:has(button[aria-label="Pause"]:enabled)`;
        const ayahTarget = (ayah: number) =>
          surface === 'rail'
            ? {
                selector: `${readyRoot} button[aria-label="Go to Surah 2, ayah ${ayah}"]`,
              }
            : {
                selector: `${readyRoot} [aria-label="Elapsed playback time"]`,
                text: `0:${String(ayah - 1).padStart(2, '0')}`,
              };
        const play = controls.getByRole('button', {
          name: 'Play',
          exact: true,
        });
        const pause = controls.getByRole('button', {
          name: 'Pause',
          exact: true,
        });
        await expect(play).toBeDisabled();
        const ready = async (ayah: number) => {
          await expect(pause).toBeEnabled();
          if (surface === 'rail')
            await expect(
              controls.getByRole('button', {
                name: `Go to Surah 2, ayah ${ayah}`,
              })
            ).toBeVisible();
          else
            await expect(
              controls.getByLabel('Elapsed playback time')
            ).toHaveText(`0:${String(ayah - 1).padStart(2, '0')}`);
        };
        const playAyah = page.getByRole('button', {
          name: 'Play ayah',
          exact: true,
        });
        await text(start.uuid).click();
        await sample(
          `${surface}ColdSelect`,
          playAyah,
          () => ready(start.ayah),
          ayahTarget(start.ayah),
          {
            operation: `${surface}SelectionFeedback`,
            selector: `${root} [aria-label="Loading Surah 2, ayah ${start.ayah}"], ${ayahTarget(start.ayah).selector}`,
          }
        );
        for (const offset of [1, 0, 1]) {
          await text(start.uuid + offset).click();
          await sample(
            `${surface}Select`,
            playAyah,
            () => ready(start.ayah + offset),
            ayahTarget(start.ayah + offset)
          );
          await pause.click();
          await expect(play).toBeEnabled();
          await sample(
            `${surface}Play`,
            play,
            async () => {
              await expect(pause).toBeVisible();
              await expect
                .poll(() =>
                  audio.evaluate((media: HTMLAudioElement) => media.paused)
                )
                .toBe(false);
              await expect
                .poll(() =>
                  audio.evaluate((media: HTMLAudioElement) => media.currentTime)
                )
                .toBeGreaterThanOrEqual(start.ayah + offset - 1);
            },
            {
              selector: control('Pause'),
              paused: false,
              audio: benchmarkAudioUrl,
            }
          );
          await sample(
            `${surface}Pause`,
            pause,
            async () => {
              await expect(play).toBeEnabled();
              await expect
                .poll(() =>
                  audio.evaluate((media: HTMLAudioElement) => media.paused)
                )
                .toBe(true);
            },
            { selector: control('Play'), paused: true }
          );
        }
        await sample(
          `${surface}Next`,
          controls.getByRole('button', { name: 'Next recitation' }),
          async () => {
            await expect(pause).toBeVisible();
            await expect(
              controls.getByRole('button', { name: 'Next recitation' })
            ).toBeDisabled();
          },
          { selector: control('Pause'), audio: nextAudioUrl, paused: false }
        );
        await sample(
          `${surface}Previous`,
          controls.getByRole('button', { name: 'Previous recitation' }),
          async () => {
            await expect(pause).toBeVisible();
            await expect(
              controls.getByRole('button', { name: 'Next recitation' })
            ).toBeEnabled();
          },
          {
            selector: control('Pause'),
            audio: benchmarkAudioUrl,
            paused: false,
          }
        );
        await pause.click();
      }
      completed = true;
    } finally {
      await writeFile(
        info.outputPath('report.json'),
        JSON.stringify(
          {
            version: 1,
            workflow: 'suhuf-playback',
            revision: execFileSync('git', ['rev-parse', 'HEAD'], {
              encoding: 'utf8',
            }).trim(),
            platform: process.platform,
            chromium: browser.version(),
            profile,
            completed,
            timings: Object.fromEntries(
              Object.entries(timings).map(([operation, samplesMs]) => {
                const ordered = [...samplesMs].sort((a, b) => a - b);
                return [
                  operation,
                  {
                    samplesMs,
                    medianMs: ordered[Math.floor(ordered.length / 2)],
                    maxMs: ordered.at(-1),
                  },
                ];
              })
            ),
          },
          null,
          2
        )
      );
    }
  });
}

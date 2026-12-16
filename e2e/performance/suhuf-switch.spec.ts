import { expect, test, type Locator } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { mockSuhuf, readerWorkspaces } from './suhuf-fixture';

const sampleCount = 10;
const switchTimeout = 25_000;

async function measureSwitch(
  tab: Locator,
  { uuid, ayah }: (typeof readerWorkspaces)[number],
  playing: boolean
) {
  const pending = await tab.evaluateHandle(
    (trigger, { uuid, ayah, switchTimeout, playing }) => {
      // Use the browser clock from the real click through the first frame
      // that can show each milestone. Test-runner polling stays out of it.
      const result = new Promise<{
        feedbackMs: number;
        activationMs: number;
        readerReadyMs: number;
        playbackContinued: boolean;
      }>((resolve, reject) => {
        let frame = 0;
        const timeout = setTimeout(() => {
          trigger.removeEventListener('click', measure, true);
          cancelAnimationFrame(frame);
          reject(new Error(`Suhuf did not restore passage ${uuid} in time`));
        }, switchTimeout);

        function measure() {
          const start = performance.now();
          const audio = document.querySelector('audio');
          const audioSource = audio?.currentSrc;
          const audioTime = audio?.currentTime ?? 0;
          const wasPlaying = audio?.paused === false;
          let feedbackMs: number | undefined;
          let activationMs: number | undefined;

          function observe() {
            const elapsed = performance.now() - start;
            const active = trigger.getAttribute('aria-current') === 'page';
            if (active || trigger.querySelector('[data-window-tab-loading]')) {
              feedbackMs ??= elapsed;
            }

            if (active) {
              activationMs ??= elapsed;
              const reader = document.querySelector('[aria-label="Book text"]');
              const visibleArea = reader?.getBoundingClientRect();
              const passage = reader
                ?.querySelector(
                  `[data-reading-passage-uuid="${uuid}"] [data-reading-text]`
                )
                ?.getBoundingClientRect();
              const atPosition = document.querySelector(
                `[aria-label="Jump from Surah 2, Ayah ${ayah}"]`
              );
              if (
                atPosition &&
                visibleArea &&
                passage &&
                passage.top < visibleArea.bottom &&
                passage.bottom > visibleArea.top
              ) {
                clearTimeout(timeout);
                const currentAudio = document.querySelector('audio');
                resolve({
                  feedbackMs: Math.round(feedbackMs ?? elapsed),
                  activationMs: Math.round(activationMs),
                  readerReadyMs: Math.round(elapsed),
                  playbackContinued: playing
                    ? wasPlaying &&
                      currentAudio === audio &&
                      currentAudio?.paused === false &&
                      currentAudio.currentSrc === audioSource &&
                      currentAudio.currentTime >= audioTime
                    : !wasPlaying && currentAudio?.paused !== false,
                });
                return;
              }
            }
            frame = requestAnimationFrame(observe);
          }

          frame = requestAnimationFrame(observe);
        }

        trigger.addEventListener('click', measure, {
          capture: true,
          once: true,
        });
      });
      // Hold the promise in a handle so the click can happen before awaiting it.
      void result.catch(() => {});
      return { result };
    },
    { uuid, ayah, switchTimeout, playing }
  );
  try {
    await tab.click({ timeout: switchTimeout });
    return await pending.evaluate(({ result }) => result);
  } finally {
    await pending.dispose();
  }
}

type Sample = Awaited<ReturnType<typeof measureSwitch>>;

function timingSummary(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return {
    median: (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[mid]) / 2,
    max: sorted[sorted.length - 1],
  };
}

for (const cpuRate of [1, 4]) {
  for (const audio of ['idle', 'playing'] as const) {
    test(`Suhuf warm switch · ${cpuRate}x CPU · audio ${audio}`, async ({
      page,
      browser,
      baseURL,
    }, info) => {
      const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
        encoding: 'utf8',
      }).trim();
      const samples: Sample[] = [];
      const bookRequests = await mockSuhuf(page, new URL(baseURL!).origin);
      let completed = false;
      try {
        await page.goto(`/suhuf/${readerWorkspaces[0].id}`, {
          waitUntil: 'domcontentloaded',
        });
        const tabs = readerWorkspaces.map(({ title }) =>
          page.getByRole('button', { name: title, exact: true })
        );
        await expect(
          page.getByRole('button', {
            name: `Jump from Surah 2, Ayah ${readerWorkspaces[0].ayah}`,
          })
        ).toBeVisible({ timeout: switchTimeout });

        const playing = audio === 'playing';
        if (playing) {
          const reader = page.getByRole('region', { name: 'Book text' });
          await reader
            .locator(
              `[data-reading-passage-uuid="${readerWorkspaces[0].uuid}"] [data-reading-text]`
            )
            .first()
            .click();
          const widget = page.getByRole('region', {
            name: 'rail playback widget',
          });
          await widget
            .getByRole('button', { name: 'Play', exact: true })
            .click();
          await expect(
            widget.getByRole('button', { name: 'Pause', exact: true })
          ).toBeVisible({ timeout: switchTimeout });
        }

        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
        await measureSwitch(tabs[1], readerWorkspaces[1], playing);
        await measureSwitch(tabs[0], readerWorkspaces[0], playing);
        const warmedRequests = bookRequests();
        expect(warmedRequests).toBe(2);

        for (let index = 0; index < sampleCount; index++) {
          const destination = index % 2 === 0 ? 1 : 0;
          const sample = await measureSwitch(
            tabs[destination],
            readerWorkspaces[destination],
            playing
          );
          samples.push(sample);
          expect(sample.playbackContinued).toBe(true);
          expect(bookRequests()).toBe(warmedRequests);
        }
        completed = true;
      } finally {
        const report = {
          version: 1,
          workflow: 'suhuf-warm-workspace-switch',
          revision,
          platform: process.platform,
          chromium: browser.version(),
          viewport: page.viewportSize(),
          cpuRate,
          audio,
          expectedSamples: sampleCount,
          completed,
          samples,
          feedbackMs: timingSummary(samples.map((sample) => sample.feedbackMs)),
          activationMs: timingSummary(
            samples.map((sample) => sample.activationMs)
          ),
          readerReadyMs: timingSummary(
            samples.map((sample) => sample.readerReadyMs)
          ),
        };
        await writeFile(
          info.outputPath('report.json'),
          JSON.stringify(report, null, 2)
        );
        console.log(JSON.stringify(report));
      }
    });
  }
}

import { expect, test, type CDPSession, type Locator } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { familyTreeApi } from '../../packages/backend/src/features/family-tree/seed/familyTreeApi';
import { surahsApi } from '../../packages/backend/src/features/books/seed/surahsApi';
import { mockNunitoSans } from '../visual/fixtures/mock-nunito-sans';
import { sampleThroughPaint, summarizeTimings } from './browser-timings';

const profiles = [
  { name: 'desktop', width: 1440, height: 900, cpuRate: 1, touch: false },
  { name: 'mobile', width: 390, height: 844, cpuRate: 4, touch: true },
] as const;
const apiOrigin = 'http://127.0.0.1:4179';
const latencyMs = 150;
const iterations = 3;
const members = familyTreeApi.map(({ id, parents, lineages, ...member }) => ({
  ...member,
  _id: id,
  parents: parents ? [parents].flat() : [],
  lineages: lineages ? [lineages].flat() : [],
}));
const prophetId = members.find(({ uuid }) => uuid === 'muhammad')!._id;
const ali = members.find(({ uuid }) => uuid === 'ali')!;

async function measureOpening(link: Locator) {
  const pending = await link.evaluateHandle((trigger, id) => {
    const result = new Promise<{
      routeMs: number;
      treeReadyMs: number;
      zoomSettledMs: number;
      slowestFrameMs: number;
      framesOver50Ms: number;
    }>((resolve, reject) => {
      let frame = 0;
      const timeout = setTimeout(() => {
        cancelAnimationFrame(frame);
        trigger.removeEventListener('click', measure, true);
        reject(new Error('Family Tree did not finish its opening zoom'));
      }, 24_000);
      function measure() {
        const start = performance.now();
        let routeMs: number | undefined;
        let treeReadyMs: number | undefined;
        let previousFrame: number | undefined;
        let slowestFrameMs = 0;
        let framesOver50Ms = 0;
        function observe(time: number) {
          const elapsed = Math.round(performance.now() - start);
          if (location.pathname === '/features/family-tree') {
            routeMs ??= elapsed;
          }
          const canvas = document.querySelector('.react-flow__renderer');
          const node = canvas?.querySelector(
            `.react-flow__node[data-id="${id}"]`
          );
          const viewport = canvas?.querySelector('.react-flow__viewport');
          if (node && viewport && canvas && routeMs !== undefined) {
            const bounds = canvas.getBoundingClientRect();
            const label = node.getBoundingClientRect();
            if (
              document.querySelector('[aria-label="Search Family Tree"]') &&
              label.width &&
              label.height &&
              label.top < bounds.bottom &&
              label.bottom > bounds.top &&
              label.left < bounds.right &&
              label.right > bounds.left
            )
              treeReadyMs ??= elapsed;

            if (treeReadyMs !== undefined) {
              if (previousFrame !== undefined) {
                const gap = time - previousFrame;
                slowestFrameMs = Math.max(slowestFrameMs, gap);
                if (gap > 50) framesOver50Ms++;
              }
              previousFrame = time;
              const zoom = new DOMMatrix(getComputedStyle(viewport).transform)
                .a;
              if (
                Math.abs(zoom - 1.2) < 0.001 &&
                Math.abs(
                  label.x + label.width / 2 - bounds.x - bounds.width / 2
                ) < 3 &&
                Math.abs(
                  label.y + label.height / 2 - bounds.y - bounds.height / 2
                ) < 3
              ) {
                clearTimeout(timeout);
                resolve({
                  routeMs,
                  treeReadyMs,
                  zoomSettledMs: elapsed,
                  slowestFrameMs: Math.round(slowestFrameMs),
                  framesOver50Ms,
                });
                return;
              }
            }
          }
          frame = requestAnimationFrame(observe);
        }
        frame = requestAnimationFrame(observe);
      }
      trigger.addEventListener('click', measure, { capture: true, once: true });
    });
    void result.catch(() => {});
    return { result };
  }, prophetId);
  try {
    await link.click();
    return await pending.evaluate(({ result }) => result);
  } finally {
    await pending.dispose();
  }
}

async function drag(
  locator: Locator,
  delta: { x: number; y: number },
  touch?: CDPSession,
  startPoint?: { x: number; y: number }
) {
  const bounds = (await locator.boundingBox())!;
  const start = startPoint ?? {
    x: bounds.x + bounds.width / 2,
    y: bounds.y + bounds.height / 2,
  };
  if (touch) {
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [start],
    });
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          { x: start.x + delta.x * fraction, y: start.y + delta.y * fraction },
        ],
      });
    }
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  } else {
    const { mouse } = locator.page();
    await mouse.move(start.x, start.y);
    await mouse.down();
    await mouse.move(start.x + delta.x, start.y + delta.y, { steps: 4 });
    await mouse.up();
  }
}

for (const profile of profiles) {
  test.describe(profile.name, () => {
    test.use({
      viewport: { width: profile.width, height: profile.height },
      isMobile: profile.touch,
      hasTouch: profile.touch,
      reducedMotion: 'no-preference',
    });

    test('Family Tree navigation and interactions', async ({
      page,
      baseURL,
      browser,
    }, info) => {
      const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
        encoding: 'utf8',
      }).trim();
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', {
        rate: profile.cpuRate,
      });
      const appOrigin = new URL(baseURL!).origin;
      await page.route(
        (url) => url.origin !== appOrigin,
        (route) => route.abort()
      );
      await mockNunitoSans(page);
      const fixtures: Record<string, unknown> = {
        '/auth/csrf': { csrfToken: 'benchmark-csrf' },
        '/user': { _id: 'reader', name: 'Reader', roles: ['user'] },
        '/windows': [],
        '/windows/sada': { open: false },
        '/books/surahs': surahsApi,
      };
      let treeRequests = 0;
      await page.route(`${apiOrigin}/**`, async (route) => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/family-tree') {
          treeRequests++;
          await new Promise((resolve) => setTimeout(resolve, latencyMs));
          return route.fulfill({ json: members });
        }
        return Object.hasOwn(fixtures, pathname)
          ? route.fulfill({ json: fixtures[pathname] })
          : route.fulfill({
              status: 404,
              json: { message: 'Unmocked benchmark request' },
            });
      });

      const sidebar = page.getByRole('complementary', {
        name: 'Features navigation',
      });
      const treeLink = sidebar.getByText('Family Tree', { exact: true });
      const appsLink = sidebar.getByText('Apps', { exact: true });
      const tree = page.locator('.react-flow');
      const viewport = tree.locator('.react-flow__viewport');
      const canvas = tree.locator('.react-flow__renderer');
      const search = page.getByRole('textbox', { name: 'Search Family Tree' });
      const results = page.getByRole('region', {
        name: 'Family Tree search results',
      });
      const person = tree.locator(`.react-flow__node[data-id="${ali._id}"]`);
      const edge = tree.locator(
        `.react-flow__edge[data-id="e${ali.parents[0]}-${ali._id}"] .react-flow__edge-path`
      );
      const zoom = () =>
        viewport.evaluate(
          (element) => new DOMMatrix(getComputedStyle(element).transform).a
        );
      const timings: Record<string, number[]> = {};
      const openings: { visit: 'first' | 'repeat'; requests: number }[] = [];
      let completed = false;
      function record(operation: string, ms: number) {
        (timings[operation] ??= []).push(ms);
      }
      const sample = sampleThroughPaint(page, timings);

      async function openTree(visit: 'first' | 'repeat') {
        const before = treeRequests;
        await expect(
          page.getByRole('heading', { name: 'Apps', exact: true })
        ).toBeVisible({ timeout: 12_000 });
        const opening = await measureOpening(treeLink);
        for (const [metric, value] of Object.entries(opening))
          record(`${visit}.${metric}`, value);
        openings.push({ visit, requests: treeRequests - before });
        await expect(search).toBeVisible();
      }

      try {
        for (let index = 0; index < iterations; index++) {
          await page.goto('/features/apps', { waitUntil: 'domcontentloaded' });
          await openTree('first');
          if (profile.touch) await appsLink.tap();
          else await appsLink.click();
          await openTree('repeat');

          for (const [name, readyText] of [
            ['Legend', 'Direct lineage'],
            ['Prophets', 'Idris'],
            ['Other names', null],
            ['Surahs', 'Al-Faatiha'],
          ]) {
            const trigger = tree.getByRole('button', { name, exact: true });
            const dialog = page.getByRole('dialog', { name, exact: true });
            await sample(
              `reference.${name}`,
              () => (profile.touch ? trigger.tap() : trigger.click()),
              async () => {
                if (readyText) {
                  await expect(
                    dialog.getByText(readyText, { exact: true })
                  ).toBeInViewport();
                } else {
                  await expect(
                    dialog
                      .getByRole('region', { name: 'Browse other names' })
                      .getByRole('button')
                      .first()
                  ).toBeInViewport();
                }
                await dialog.evaluate(async (element) => {
                  const backdrop = document.querySelector(
                    '.chakra-dialog__backdrop[data-state="open"]'
                  );
                  const animations = [
                    ...element.getAnimations(),
                    ...(backdrop?.getAnimations() ?? []),
                  ];
                  await Promise.allSettled(
                    animations.map((animation) => animation.finished)
                  );
                });
              }
            );
            if (name === 'Other names') {
              const maryam = dialog.getByRole('button', { name: /^Maryam/ });
              await sample(
                'reference.otherNamesSearch',
                () =>
                  dialog
                    .getByRole('textbox', { name: 'Search other names' })
                    .fill('Maryam'),
                () => expect(maryam).toBeInViewport()
              );
              await sample(
                'reference.otherNamesDetails',
                () => maryam.click(),
                () =>
                  expect(
                    dialog.getByRole('link', { name: /^19:16/ })
                  ).toHaveAttribute('href', 'https://quran.com/19/16-36')
              );
            }
            if (name === 'Surahs') {
              await sample(
                'reference.surahSearch',
                () =>
                  dialog
                    .getByRole('textbox', { name: 'Search surahs' })
                    .fill('114'),
                async () => {
                  await expect(
                    dialog.getByText('An-Naas', { exact: true })
                  ).toBeInViewport();
                  await expect(
                    dialog.getByText('Al-Faatiha', { exact: true })
                  ).toHaveCount(0);
                }
              );
            }
            await dialog.getByRole('button', { name: `Close ${name}` }).click();
            await expect(dialog).toBeHidden();
          }

          let initialZoom = await zoom();
          await sample(
            'zoomIn',
            () => tree.getByRole('button', { name: 'Zoom In' }).click(),
            () => expect.poll(zoom).toBeGreaterThan(initialZoom + 0.1)
          );
          initialZoom = await zoom();
          await sample(
            'zoomOut',
            () => tree.getByRole('button', { name: 'Zoom Out' }).click(),
            () => expect.poll(zoom).toBeLessThan(initialZoom - 0.1)
          );
          await sample(
            'fitView',
            () => tree.getByRole('button', { name: 'Fit View' }).click(),
            async () => {
              await expect.poll(zoom).toBeLessThan(0.85);
              await expect(
                tree.locator(`.react-flow__node[data-id="${members[0]._id}"]`)
              ).toBeInViewport();
              await expect(person).toBeInViewport();
            }
          );

          const result = results.getByRole('button', { name: /^Ali\s/ });
          await sample(
            'search',
            () => search.fill(index % 2 ? 'Ali' : 'علي'),
            () => expect(result).toBeVisible()
          );
          await sample(
            'searchJump',
            () => result.click(),
            async () => {
              await expect(results).toBeHidden();
              await expect
                .poll(async () => {
                  const [a, b] = await Promise.all([
                    canvas.boundingBox(),
                    person.boundingBox(),
                  ]);
                  return Math.hypot(
                    a!.x + a!.width / 2 - b!.x - b!.width / 2,
                    a!.y + a!.height / 2 - b!.y - b!.height / 2
                  );
                })
                .toBeLessThan(3);
              await expect.poll(zoom).toBeGreaterThanOrEqual(1.6);
            }
          );

          await sample(
            'lock',
            () =>
              tree.getByRole('button', { name: 'Lock node dragging' }).click(),
            () => expect(person).not.toHaveClass(/\bdraggable\b/)
          );
          await sample(
            'unlock',
            () =>
              tree
                .getByRole('button', { name: 'Unlock node dragging' })
                .click(),
            () => expect(person).toHaveClass(/\bdraggable\b/)
          );
          const position = (await person.boundingBox())!;
          const connection = await edge.getAttribute('d');
          expect(connection).toBeTruthy();
          await sample(
            'dragPerson',
            () =>
              drag(person, { x: 44, y: 29 }, profile.touch ? cdp : undefined),
            async () => {
              await expect
                .poll(async () => (await person.boundingBox())!.x)
                .toBeGreaterThan(position.x + 15);
              await expect(edge).not.toHaveAttribute('d', connection!);
              await expect(tree.locator('.react-flow__connection')).toHaveCount(
                0
              );
            }
          );
          const panStart = await canvas.evaluate((element) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            for (const row of [0.35, 0.6, 0.74]) {
              for (const column of [0.2, 0.75, 0.5]) {
                const point = { x: x + width * column, y: y + height * row };
                if (
                  document
                    .elementFromPoint(point.x, point.y)
                    ?.closest('.react-flow__pane')
                )
                  return point;
              }
            }
            throw new Error('No open canvas area for the pan gesture');
          });
          const beforePan = (await person.boundingBox())!;
          await sample(
            'pan',
            () =>
              drag(
                canvas,
                { x: 48, y: 30 },
                profile.touch ? cdp : undefined,
                panStart
              ),
            () =>
              expect
                .poll(async () => (await person.boundingBox())!.x)
                .toBeGreaterThan(beforePan.x + 25)
          );
        }
        completed = true;
      } finally {
        const report = {
          version: 1,
          workflow: 'family-tree',
          revision,
          profile,
          chromium: browser.version(),
          completed,
          fixture: { members: members.length, latencyMs, iterations },
          openings,
          treeRequests,
          timings: summarizeTimings(timings),
        };
        await writeFile(
          info.outputPath('report.json'),
          JSON.stringify(report, null, 2)
        );
        console.log(JSON.stringify(report));
      }
    });
  });
}

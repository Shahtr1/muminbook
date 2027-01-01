import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  QURAN_AYAH_COUNT,
  QuranDivisionType,
  type QuranDivisionColors,
} from '../../packages/platform/core/src/reading/quran';
import type { Suhuf, SuhufConfig } from '../../packages/suhuf/src/types';
import { readingFileKey } from '../../packages/suhuf/src/workspace/workspaceTabs';
import { mockNunitoSans } from './fixtures/mock-nunito-sans';
import { recitationMedia } from './fixtures/recitation-media';

type BundledAyah = {
  uuid: number;
  sno: number;
  surahId: number;
  juzId: number;
  manzil: number;
  hizbQuarter: number;
  ruku: number;
  surahStart: boolean;
  ayah: string;
};

const { excerpts, divisionTotals } = JSON.parse(
  readFileSync(new URL('./fixtures/quran-reader.json', import.meta.url), 'utf8')
) as { excerpts: BundledAyah[]; divisionTotals: Record<string, unknown> };
const ayatByUuid = new Map(excerpts.map((ayah) => [ayah.uuid, ayah]));
const surahs = [
  { uuid: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', transliteration: 'Al-Fatiha', totalAyat: 7 },
  {
    uuid: 2,
    name: 'سُورَةُ البَقَرَةِ',
    transliteration: 'Al-Baqara',
    totalAyat: 286,
  },
  { uuid: 114, name: 'سُورَةُ النَّاسِ', transliteration: 'An-Nas', totalAyat: 6 },
].map((surah) => ({ ...surah, _id: String(surah.uuid) }));
const juz = Array.from({ length: 30 }, (_, index) => ({
  _id: String(index + 1),
  uuid: index + 1,
  transliteration: `Juz ${index + 1}`,
}));

function divisions(ayah: BundledAyah) {
  return {
    surah: ayah.surahId,
    juz: ayah.juzId,
    manzil: ayah.manzil,
    hizb: Math.ceil(ayah.hizbQuarter / 4),
    ruku: ayah.ruku,
  };
}

const scenarios = (['light', 'dark'] as const).flatMap((mode) => [
  {
    mode,
    synced: false,
    title: 'Quran jumps, division colors and approved frame',
  },
  { mode, synced: true, title: 'Quran IndoPak Nastaleeq edition' },
]);

for (const { mode, synced, title } of scenarios) {
  test(`${title} in ${mode}`, async ({ page }, info) => {
    test.setTimeout(120_000);
    await mockNunitoSans(page);
    await page.route(
      'https://example.test/quran-recitation.mp3',
      recitationMedia(30)
    );
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      mode
    );
    const path = '/suhuf/quran-visual';
    const translationPath = '/suhuf/translation-visual';
    const firstAyahText = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ';
    const firstAyahMarker = '۟';
    const secondAyahMarker = '۟ۘ';
    const sourceMarkers = new Map([
      [1, firstAyahMarker],
      [2, secondAyahMarker],
    ]);
    const workspace: Suhuf = {
      _id: 'quran-visual',
      title: 'Quran reader',
      config: {
        readingFiles: {
          [readingFileKey('indopak')]: {
            sidebar: 'list',
            sidebarOpen: !synced,
          },
        },
        panels: [
          {
            active: true,
            direction: 'left',
            fileType: 'reading',
            source: 'indopak',
            activeTabId: 'book:indopak',
            tabs: [
              { id: 'book:indopak', fileType: 'reading', source: 'indopak' },
              ...(synced
                ? [
                    {
                      id: 'book:sahih',
                      fileType: 'reading' as const,
                      source: 'sahih',
                    },
                  ]
                : []),
            ],
          },
        ],
      },
    };
    let colors: Partial<QuranDivisionColors> & {
      readingTextScale?: { ar?: number; en?: number };
    } = {};
    let delayedJump: { anchor: number; release: Promise<void> } | undefined;
    let earlierPage: Promise<void> | undefined;
    let toolbarConfigWrites = 0;
    const requests: URLSearchParams[] = [];
    const fixtures: Record<string, unknown> = {
      '/auth/csrf': { csrfToken: 'visual-test-token' },
      '/user': { _id: 'reader', email: 'reader@example.test', roles: ['user'] },
      '/windows': [],
      '/books': [
        { uuid: 'indopak', label: 'Quran' },
        { uuid: 'sahih', label: 'Sahih International' },
      ],
      '/books/quran-structure': divisionTotals,
      '/books/surahs': surahs,
      '/books/juz': juz,
      [path]: workspace,
      [translationPath]: {
        _id: 'translation-visual',
        title: 'Translation workspace',
        config: {
          panels: [
            {
              activeTabId: 'book:sahih',
              tabs: [
                {
                  id: 'book:sahih',
                  fileType: 'reading',
                  source: 'sahih',
                  division: {
                    divisionType: QuranDivisionType.Juz,
                    divisionNumber: 1,
                  },
                },
              ],
              direction: 'left',
              active: true,
              fileType: 'reading',
              source: 'sahih',
              division: {
                divisionType: QuranDivisionType.Juz,
                divisionNumber: 1,
              },
            },
          ],
        },
      } satisfies Suhuf,
    };
    await page.route('http://localhost:4005/**', async (route) => {
      const { pathname, searchParams } = new URL(route.request().url());
      if (pathname === '/suhuf/annotations')
        return route.fulfill({ json: { items: [], nextCursor: null } });
      if (pathname === '/suhuf/quran-reading-preferences') {
        if (route.request().method() === 'PATCH')
          colors = { ...colors, ...route.request().postDataJSON() };
        return route.fulfill({ json: colors });
      }
      if (pathname === `${translationPath}/config`)
        return route.fulfill({ json: fixtures[translationPath] });
      if (pathname === `${path}/config`) {
        const { panels, positions, layout, readingFiles, recitationAyah } =
          route.request().postDataJSON() as SuhufConfig;
        if (layout && 'showReadingToolbars' in layout) toolbarConfigWrites++;
        if (panels) workspace.config!.panels = panels;
        if (positions)
          workspace.config!.positions = {
            ...workspace.config!.positions,
            ...positions,
          };
        if (layout)
          workspace.config!.layout = { ...workspace.config!.layout, ...layout };
        if (recitationAyah !== undefined)
          workspace.config!.recitationAyah = recitationAyah;
        if (readingFiles) {
          const saved = (workspace.config!.readingFiles ??= {});
          for (const [key, patch] of Object.entries(readingFiles))
            saved[key] = { ...saved[key], ...patch };
        }
        return route.fulfill({ json: workspace });
      }
      if (pathname === '/books/quran-recitations')
        return route.fulfill({
          json: [
            {
              id: '7',
              name: 'Mishary Rashid Alafasy',
              style: 'Murattal',
              qiraat: 'Hafs',
              beta: false,
            },
            {
              id: '174',
              name: 'Yasser ad-Dussary',
              style: 'Murattal',
              qiraat: 'Hafs',
              beta: true,
            },
          ],
        });
      if (/^\/books\/quran-recitations\/[^/]+\/\d+$/u.test(pathname))
        return route.fulfill({
          json: {
            audioUrl: 'https://example.test/quran-recitation.mp3',
            timings: [
              { ayah: 1, startMs: 0, endMs: 4_000 },
              { ayah: 2, startMs: 4_000, endMs: 8_000 },
            ],
          },
        });
      const translation = pathname === '/books/sahih';
      if (pathname !== '/books/indopak' && !translation) {
        return Object.hasOwn(fixtures, pathname)
          ? route.fulfill({ json: fixtures[pathname] })
          : route.fallback();
      }
      requests.push(searchParams);
      const before = Number(searchParams.get('beforeUuid'));
      const after = Number(searchParams.get('afterUuid'));
      if (before && earlierPage) await earlierPage;
      const number = Number(searchParams.get('divisionNumber')) || 1;
      const type = (searchParams.get('divisionType') ??
        'surah') as QuranDivisionType;
      const anchor =
        before || after
          ? undefined
          : Number(searchParams.get('atUuid')) ||
            excerpts.find((ayah) => divisions(ayah)[type] === number)!.uuid;
      if (delayedJump && anchor === delayedJump.anchor)
        await delayedJump.release;
      const start = before
        ? Math.max(1, before - 40)
        : anchor
          ? Math.max(1, anchor - 12)
          : after + 1;
      const end = Math.min(
        QURAN_AYAH_COUNT,
        before ? before - 1 : (anchor ?? start) + 39
      );
      const data = Array.from({ length: end - start + 1 }, (_, index) => {
        const ayah = ayatByUuid.get(start + index);
        if (!ayah)
          throw new Error(`Missing reader fixture ayah ${start + index}`);
        const membership = divisions(ayah);
        const previous = ayatByUuid.get(ayah.uuid - 1);
        const sourceMarker =
          synced && !translation ? sourceMarkers.get(ayah.uuid) : undefined;
        const sourceText = ayah.uuid === 1 ? firstAyahText : ayah.ayah;
        return {
          _id: String(ayah.uuid),
          uuid: ayah.uuid,
          surahId: String(ayah.surahId),
          surahStart: ayah.surahStart,
          ayahNumber: ayah.sno,
          passage: {
            uuid: ayah.uuid,
            ayahNumber: ayah.sno,
            divisions: membership,
            starts: Object.values(QuranDivisionType).filter(
              (type) =>
                !previous || divisions(previous)[type] !== membership[type]
            ),
          },
          ...(sourceMarker && {
            words: [
              { position: 1, char_type_name: 'word', text: sourceText },
              { position: 2, char_type_name: 'end', text: sourceMarker },
            ],
          }),
          content: translation
            ? { text: `Translation of ayah ${ayah.uuid}.` }
            : synced
              ? {
                  text: sourceMarker
                    ? `${sourceText} ${sourceMarker}`
                    : ayah.ayah,
                  script: 'indopak-nastaleeq',
                }
              : { text: ayah.ayah },
        };
      });
      return route.fulfill({
        json: {
          anchorUuid: anchor,
          data,
          prevCursor: start,
          nextCursor: end,
          hasPrevious: start > 1,
          hasNext: end < QURAN_AYAH_COUNT,
        },
      });
    });

    await page.goto(path);
    const reader = page.getByRole('region', { name: 'Book text' });
    if (synced) {
      const ayah = reader.locator('[data-reading-ayah="1"]');
      const marker = ayah.locator('[data-reading-ayah-marker]');
      const markerIcon = marker.locator(':scope > span');
      const compact = info.project.name === 'mobile';
      const markerFontSize = compact ? 32 : 40;
      const expectedSize = compact ? 28 : 34;
      await expect(ayah.first()).toBeVisible({ timeout: 20_000 });
      await expect
        .poll(async () =>
          (await ayah.allTextContents()).join(' ').replace(/\s+/gu, ' ')
        )
        .toBe(`${firstAyahText} ${firstAyahMarker}`);
      await expect(markerIcon).toHaveCSS('font-size', `${markerFontSize}px`);
      await expect(markerIcon).toHaveCSS('font-family', 'IndoPakNastaleeq');
      const markerSize = () =>
        markerIcon.evaluate((element) => {
          const { width, height } = element.getBoundingClientRect();
          return { width, height };
        });
      await expect(ayah.first()).toHaveCSS('font-family', 'IndoPakNastaleeq');
      expect(
        await ayah.first().evaluate(async () => {
          const faces = await document.fonts.load('32px IndoPakNastaleeq');
          return faces.some(({ status }) => status === 'loaded');
        })
      ).toBe(true);
      await expect
        .poll(async () => (await markerSize()).height)
        .toBe(expectedSize);
      const originalMarkerSize = await markerSize();
      expect(originalMarkerSize.width).toBeGreaterThanOrEqual(expectedSize);
      const pauseMarker = reader
        .locator('[data-reading-ayah="2"]')
        .locator('[data-reading-ayah-marker] > span');
      await expect(pauseMarker).toHaveText(secondAyahMarker);
      if (compact) {
        const alignment = await pauseMarker.evaluate((element) => {
          const glyph = element.querySelector('span')!;
          const ayahText = element
            .closest('[data-reading-ayah]')!
            .querySelector('[data-reading-text]')!;
          const line = element
            .closest('[data-reading-line]')!
            .getBoundingClientRect();
          function baseline(container: Element) {
            const probe = document.createElement('span');
            probe.style.display = 'inline-block';
            container.append(probe);
            const top = probe.getBoundingClientRect().top;
            probe.remove();
            return top;
          }
          const markerBaseline = baseline(glyph);
          const textBaseline = baseline(ayahText);
          const { fontSize, fontFamily } = getComputedStyle(glyph);
          const canvas = document.createElement('canvas').getContext('2d')!;
          canvas.font = `${fontSize} ${fontFamily}`;
          const ink = canvas.measureText(glyph.textContent!);
          return {
            baselineDifference: Math.abs(markerBaseline - textBaseline),
            inkWithinLine:
              markerBaseline - ink.actualBoundingBoxAscent >= line.top &&
              markerBaseline + ink.actualBoundingBoxDescent <= line.bottom,
          };
        });
        expect(alignment.baselineDifference).toBeLessThan(1);
        expect(alignment.inkWithinLine).toBe(true);
      }
      if (info.project.name === 'desktop') {
        const text = ayah.first().locator('[data-reading-text]');
        await text.hover();
        await expect(ayah.first()).toHaveAttribute('data-highlighted', '');
        await expect(text).not.toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await expect(marker).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await text.click();
        const selection = await page.evaluate(() => getSelection()?.toString());
        expect(selection).toContain('الرَّحِیْمِ');
        expect(selection).not.toContain(firstAyahMarker);
        const selectionStyle = await text.evaluate((element) => {
          const selected = getComputedStyle(element, '::selection');
          return {
            background: selected.backgroundColor,
            preservesTextColor:
              selected.color === getComputedStyle(element).color,
          };
        });
        expect(selectionStyle).toEqual({
          background:
            mode === 'light' ? 'rgb(215, 214, 214)' : 'rgb(59, 59, 59)',
          preservesTextColor: true,
        });
        await page.evaluate(() => getSelection()?.removeAllRanges());
        expect(
          await markerIcon
            .locator('span')
            .evaluate(
              (element) =>
                getComputedStyle(element, '::selection').backgroundColor
            )
        ).toBe('rgba(0, 0, 0, 0)');
        await marker.hover();
        await expect(ayah.first()).not.toHaveAttribute('data-highlighted');
        await page.mouse.move(0, 0);
      }
      const header = reader.locator('[data-reading-header]').first();
      const line = reader.locator('[data-reading-line]').first();
      const tools = page.getByRole('navigation', { name: 'Reading tools' });
      const textSize = (element: Element) =>
        Number.parseFloat(getComputedStyle(element).fontSize);
      const originalSize = await line.evaluate(textSize);
      const originalHeight = (await line.boundingBox())!.height;
      const headerHeight = (await header.boundingBox())!.height;
      const title = header.getByRole('heading');
      const originalTitleSize = await title.evaluate(textSize);
      await tools.getByRole('button', { name: 'Increase text size' }).click();
      await expect
        .poll(() => line.evaluate(textSize))
        .toBeGreaterThan(originalSize);
      await expect
        .poll(async () => (await line.boundingBox())?.height)
        .toBeGreaterThan(originalHeight);
      expect((await header.boundingBox())!.height).toBeGreaterThan(
        headerHeight
      );
      await expect
        .poll(() => title.evaluate(textSize))
        .toBeGreaterThan(originalTitleSize);
      await expect(markerIcon).toHaveCSS(
        'font-size',
        `${markerFontSize * 1.1}px`
      );
      await expect
        .poll(async () => (await markerSize()).height)
        .toBeGreaterThan(originalMarkerSize.height);
      await expect(tools.getByText('1:1', { exact: true })).toBeVisible();

      await page.getByRole('button', { name: 'List', exact: true }).click();
      await expect(
        page.getByRole('region', { name: 'Book sidebar' })
      ).toBeVisible();
      await page.getByRole('tab', { name: 'Sahih International' }).click();
      const openingTranslation = reader.locator(
        '[data-reading-ayah="1"] [data-reading-text]'
      );
      await expect(openingTranslation.first()).toBeInViewport();
      await expect
        .poll(async () =>
          (await openingTranslation.allTextContents()).join(' ')
        )
        .toBe('Translation of ayah 1.');
      await expect(
        page.getByRole('region', { name: 'Book sidebar' })
      ).toHaveCount(0);
      await expect(reader.locator('[data-reading-line]').first()).toHaveCSS(
        'font-size',
        '20px'
      );
      if (info.project.name === 'desktop' && mode === 'light') {
        await page
          .getByRole('button', { name: 'Quran reading settings' })
          .click();
        const preferences = page.getByRole('dialog', {
          name: 'Quran reading settings',
        });
        await preferences.getByLabel('Juz', { exact: true }).fill('#165c96');
        await preferences
          .getByRole('button', { name: 'Save settings' })
          .click();
        await expect(preferences).toBeHidden();
      }
      await page.getByRole('tab', { name: 'Quran' }).click();
      await expect(
        page.getByRole('region', { name: 'Book sidebar' })
      ).toBeVisible();
      await expect
        .poll(() => line.evaluate(textSize))
        .toBeGreaterThan(originalSize);
      await expect
        .poll(
          () =>
            workspace.config!.readingFiles?.[readingFileKey('indopak')]
              ?.textScale === 110 &&
            Object.values(workspace.config!.readingFiles ?? {}).some(
              (file) => file.sidebarOpen
            )
        )
        .toBe(true);
      await page.reload();
      await expect(
        page.getByRole('region', { name: 'Book sidebar' })
      ).toBeVisible();
      await expect
        .poll(() => line.evaluate(textSize))
        .toBeGreaterThan(originalSize);
      await tools.getByRole('button', { name: 'Decrease text size' }).click();
      await expect.poll(() => line.evaluate(textSize)).toBe(originalSize);
      await page.getByRole('button', { name: 'List', exact: true }).click();
      const screenshot = info.outputPath('quran-indopak.png');
      await reader.screenshot({ path: screenshot });
      await info.attach(`quran-indopak-${mode}`, {
        path: screenshot,
        contentType: 'image/png',
      });
      const recitationWidget = page.locator('[data-sada-widget="rail"]');
      await expect(recitationWidget).toBeVisible();
      await expect(marker.getByRole('button')).toHaveCount(0);
      const selectedAyah = reader
        .locator('[data-reading-ayah="2"] [data-reading-text]')
        .first();
      const savedRecitationAyah = page.waitForResponse((response) => {
        if (
          response.request().method() !== 'PATCH' ||
          new URL(response.url()).pathname !== `${path}/config`
        )
          return false;
        return (
          (response.request().postDataJSON() as SuhufConfig).recitationAyah ===
          2
        );
      });
      await selectedAyah.click();
      const passageMenu = page.getByRole('dialog', {
        name: 'Passage connections',
      });
      await expect(passageMenu).toBeVisible();
      await expect(page.locator('audio')).toHaveCount(0);
      await passageMenu.getByRole('button', { name: 'Play ayah' }).click();
      await expect((await savedRecitationAyah).ok()).toBe(true);
      await expect(recitationWidget.getByLabel('Surah 1, ayah 2')).toHaveText(
        '1:2'
      );
      await recitationWidget
        .getByRole('button', { name: 'Pause', exact: true })
        .click();
      const railScreenshot = info.outputPath(`recitation-rail-${mode}.png`);
      await recitationWidget.screenshot({ path: railScreenshot });
      await info.attach(`recitation-rail-${mode}`, {
        path: railScreenshot,
        contentType: 'image/png',
      });
      await expect(
        recitationWidget.getByRole('button', { name: 'Play' })
      ).toBeEnabled();
      await tools.getByRole('button', { name: 'Increase text size' }).click();
      await page.getByRole('button', { name: 'List', exact: true }).click();
      const leftPane = page.getByRole('region', { name: 'Left pane' });
      await leftPane
        .getByRole('button', { name: 'Move to other pane' })
        .click();
      const rightPane = page.getByRole('region', { name: 'Right pane' });
      await expect(
        rightPane.getByRole('tab', { name: 'Quran' })
      ).toHaveAttribute('aria-selected', 'true');
      await expect(
        rightPane.getByRole('region', { name: 'Book sidebar' })
      ).toBeVisible();
      await expect
        .poll(() =>
          rightPane.locator('[data-reading-line]').first().evaluate(textSize)
        )
        .toBeGreaterThan(originalSize);
      await expect(
        rightPane
          .getByRole('navigation', { name: 'Reading tools' })
          .getByText('1:1', { exact: true })
      ).toBeVisible();
      if (info.project.name === 'desktop' && mode === 'light') {
        await page.goto(translationPath);
        const translationOpening = reader.locator(
          '[data-reading-division="Start of Juz 1"]'
        );
        await expect(translationOpening).toHaveText('Translation of ayah 1.');
        await expect(translationOpening).toHaveCSS('color', 'rgb(64, 64, 64)');
        await expect(translationOpening).toHaveCSS(
          'background-color',
          'rgba(0, 0, 0, 0)'
        );
        await expect(translationOpening).toHaveCSS('direction', 'ltr');
      }
      return;
    }
    const tools = page.getByRole('navigation', { name: 'Reading tools' });
    const toolbarsToggle = page.getByRole('button', {
      name: 'Reading toolbars',
    });
    const toolbarsSlash = toolbarsToggle.locator(':scope > svg > path');
    const maximize = page.getByRole('button', {
      name: 'Maximize reading area',
    });
    await expect(maximize).toBeVisible({ timeout: 20_000 });
    await expect(toolbarsToggle).toHaveCount(0);
    const listToggle = page.getByRole('button', { name: 'List', exact: true });
    await expect(tools.getByText('1:1', { exact: true })).toBeVisible({
      timeout: 20_000,
    });
    await listToggle.click();
    const frame = reader
      .getByRole('heading', { name: surahs[0].name })
      .locator('xpath=../..');
    const dimensions = await frame.evaluate((element) => ({
      frame: element.querySelector('svg')!.getBoundingClientRect().height,
      row: element.parentElement!.getBoundingClientRect().height,
      title: Number.parseFloat(
        getComputedStyle(element.querySelector('h2')!).fontSize
      ),
    }));
    expect(dimensions.frame).toBeCloseTo(dimensions.row);
    expect(dimensions.title).toBeLessThanOrEqual(24);
    const left = frame.getByRole('img', { name: 'Surah 1', exact: true });
    const right = frame.getByRole('img', { name: 'Juz 1', exact: true });
    expect((await left.boundingBox())!.x).toBeLessThan(
      (await right.boundingBox())!.x
    );
    await expect(frame).toHaveScreenshot(`quran-frame-${mode}.png`);
    for (const [badge, label] of [
      [left, 'Surah number 1'],
      [right, 'Juz number 1'],
    ] as const) {
      const tooltip = page.getByRole('tooltip', { name: label, exact: true });
      if (info.project.name === 'mobile') await badge.tap();
      else await badge.hover();
      await expect(tooltip).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(tooltip).toBeHidden();
    }
    if (info.project.name === 'desktop') {
      await page.mouse.move(0, 0);
      await reader.focus();
      await page.keyboard.press('Tab');
      await expect(left).toBeFocused();
      await expect(
        page.getByRole('tooltip', { name: 'Surah number 1' })
      ).toBeVisible();
      await page.keyboard.press('Escape');
    }

    const list = page.getByRole('region', { name: 'Book sidebar' });
    await listToggle.click();
    const search = list.getByPlaceholder('Search surahs');
    await search.fill('An-Nas');
    await list.getByText('114. An-Nas', { exact: true }).click();
    const nas = reader.getByRole('heading', { name: surahs[2].name });
    await expect(nas).toBeInViewport();
    await expect(
      reader.getByRole('img', { name: 'Surah 114' })
    ).toBeInViewport();
    await expect(reader.getByRole('img', { name: 'Juz 30' })).toBeInViewport();
    const surahNumber = reader
      .getByRole('img', { name: 'Surah 114' })
      .locator('svg text');
    await expect(surahNumber).toHaveText('١١٤');
    const numeral = await surahNumber.evaluate((element: SVGTextElement) => {
      const marker = element.ownerSVGElement!.viewBox.baseVal.width;
      const bounds = element.getBBox();
      return {
        left: bounds.x / marker,
        right: (bounds.x + bounds.width) / marker,
      };
    });
    expect(numeral.left).toBeGreaterThan(0.23);
    expect(numeral.right).toBeLessThan(0.77);
    await expect
      .poll(async () =>
        Math.abs((await nas.boundingBox())!.y - (await reader.boundingBox())!.y)
      )
      .toBeLessThan(26);
    await expect(tools.getByText('114:1', { exact: true })).toBeVisible();
    const requestsAtNas = requests.length;

    const changeFilter = async (label: string) => {
      await list
        .getByRole('button', { name: 'Filter Quran divisions' })
        .click();
      await page
        .getByRole('dialog', { name: 'Filter Quran divisions' })
        .getByText(label, { exact: true })
        .click();
    };
    const top = await reader.evaluate((element) => element.scrollTop);
    await changeFilter('Juz');
    await expect(
      list.getByRole('button', { name: '30. Juz 30' })
    ).toHaveAttribute('aria-current', 'true');
    await expect(list.getByText('30. Juz 30', { exact: true })).toHaveCSS(
      'font-size',
      info.project.name === 'mobile' ? '10px' : '13px'
    );
    expect(
      (await list.getByRole('button', { name: '30. Juz 30' }).boundingBox())!
        .height
    ).toBeGreaterThan(info.project.name === 'mobile' ? 24 : 50);
    const divisionFade = list.locator('[data-scroll-fade]');
    const divisionScroller = divisionFade.getByRole('list');
    await expect(divisionFade).toHaveAttribute('data-scroll-fade', 'top');
    const juzListEnd = await divisionScroller.evaluate((element) => {
      const end = element.scrollTop;
      element.scrollTop = 0;
      return end;
    });
    await expect(divisionFade).toHaveAttribute('data-scroll-fade', 'bottom');
    await expect(list.getByPlaceholder('Find a Juz')).toBeVisible();
    await expect(divisionFade.getByPlaceholder('Find a Juz')).toHaveCount(0);
    await divisionScroller.evaluate((element, top) => {
      element.scrollTop = top;
    }, juzListEnd);
    expect(await reader.evaluate((element) => element.scrollTop)).toBe(top);
    expect(requests).toHaveLength(requestsAtNas);

    const prepend = Promise.withResolvers<void>();
    earlierPage = prepend.promise;
    const earlierAyah = reader
      .locator('[data-reading-ayah="6219"] [data-reading-text]')
      .first();
    let anchorY: number;
    try {
      await reader.evaluate((element) => {
        element.scrollTop = 7;
      });
      await expect
        .poll(() =>
          requests
            .slice(requestsAtNas)
            .some((query) => query.get('beforeUuid') === '6219')
        )
        .toBe(true);
      anchorY = (await earlierAyah.boundingBox())!.y;
    } finally {
      earlierPage = undefined;
      prepend.resolve();
    }
    expect(
      requests.slice(requestsAtNas).every((query) => !query.has('afterUuid'))
    ).toBe(true);
    await expect
      .poll(() => reader.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(7);
    await expect
      .poll(async () => (await earlierAyah.boundingBox())?.y)
      .toBeCloseTo(anchorY, 0);
    expect((await earlierAyah.textContent())?.split(' ')[0]).toBe(
      ayatByUuid.get(6219)!.ayah.trim().split(' ')[0]
    );

    await list.getByPlaceholder('Find a Juz').fill('Juz 2');
    const juzLoad = Promise.withResolvers<void>();
    delayedJump = { anchor: 149, release: juzLoad.promise };
    try {
      await list.getByText('2. Juz 2', { exact: true }).click();
      const loading = reader.getByRole('status', { name: 'Loading book text' });
      await expect(loading).toBeVisible();
      const [loaderBox, readerBox] = await Promise.all([
        loading.boundingBox(),
        reader.evaluate((element) => ({
          height: element.clientHeight,
          width: element.clientWidth,
        })),
      ]);
      expect(
        Math.abs(loaderBox!.height - readerBox.height)
      ).toBeLessThanOrEqual(1);
      expect(Math.abs(loaderBox!.width - readerBox.width)).toBeLessThanOrEqual(
        1
      );
    } finally {
      juzLoad.resolve();
      delayedJump = undefined;
    }
    await expect(tools.getByText('2:142', { exact: true })).toBeVisible();
    await listToggle.click();
    const opening = reader
      .locator('[data-reading-division="Start of Juz 2"]')
      .first();
    await expect(opening).toBeInViewport();
    if (info.project.name === 'mobile') {
      // Tapping text also selects the ayah for Connections. Exercise
      // keyboard focus to test the division tooltip independently.
      await page.keyboard.press('Tab');
      await opening.focus();
    } else await opening.hover();
    await expect(
      page.getByRole('tooltip', { name: 'Start of Juz 2' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Quran reading settings' }).click();
    const preferences = page.getByRole('dialog', {
      name: 'Quran reading settings',
    });
    await preferences.getByLabel('Juz', { exact: true }).fill('#165c96');
    await preferences.getByLabel('Hizb', { exact: true }).fill('#7841a2');
    await preferences.getByRole('button', { name: 'Save settings' }).click();
    await expect(preferences).toBeHidden();
    expect(colors.juz).toBe('#165c96');
    await expect(opening).toHaveCSS('color', 'rgb(22, 92, 150)');
    expect(
      await opening.evaluate(
        (element: HTMLElement) => element.style.backgroundColor
      )
    ).toBe('');

    await listToggle.click();
    const topAtJuz = await reader.evaluate((element) => element.scrollTop);
    await list.getByRole('button', { name: 'Filter Quran divisions' }).click();
    const filter = page.getByRole('dialog', { name: 'Filter Quran divisions' });
    await expect(filter.getByText('Juz', { exact: true })).toHaveCSS(
      'color',
      'rgb(22, 92, 150)'
    );
    const hizbLabel = filter.getByText('Hizb', { exact: true });
    await expect(hizbLabel).toHaveCSS('color', 'rgb(120, 65, 162)');
    await hizbLabel.click();
    await expect(
      list.getByRole('button', { name: /^3\. Hizb 3/ })
    ).toHaveAttribute('aria-current', 'true');
    expect(await reader.evaluate((element) => element.scrollTop)).toBe(
      topAtJuz
    );
    const hizbOpening = reader
      .locator('[data-reading-division="Start of Hizb 3"]')
      .first();
    await expect(hizbOpening).toBeInViewport();
    await expect(hizbOpening).toHaveCSS('color', 'rgb(120, 65, 162)');
    await expect(opening).toHaveCount(0);
    await expect
      .poll(
        () =>
          workspace.config?.readingFiles?.[readingFileKey('indopak')]
            ?.divisionFilter
      )
      .toBe(QuranDivisionType.Hizb);
    await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await expect
      .poll(() =>
        Object.values(workspace.config?.positions ?? {}).some(
          ({ uuid }) => uuid === 149
        )
      )
      .toBe(true);
    await maximize.click();
    await expect(toolbarsToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(toolbarsSlash).toBeVisible();
    await expect(tools).toBeHidden();
    await expect(list).toBeHidden();
    const readingWidth = () =>
      reader.evaluate((element) => element.clientWidth);
    const widthWithoutTools = await readingWidth();
    await toolbarsToggle.press('Space');
    await expect(toolbarsToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toolbarsSlash).toHaveCount(0);
    await expect(tools).toBeVisible();
    await expect(list).toBeVisible();
    await expect.poll(readingWidth).toBeLessThan(widthWithoutTools);
    await page.getByRole('button', { name: 'Restore workspace' }).click();
    await expect(toolbarsToggle).toHaveCount(0);
    await expect(tools.getByText('2:142', { exact: true })).toBeVisible();
    await expect(list).toBeVisible();

    await maximize.click();
    await expect(toolbarsToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(tools).toBeHidden();
    await page.reload();
    await expect(maximize).toBeVisible();
    await expect(toolbarsToggle).toHaveCount(0);
    await expect(tools.getByText('2:142', { exact: true })).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      list.getByRole('button', { name: /^3\. Hizb 3/ })
    ).toHaveAttribute('aria-current', 'true');
    expect(requests.some((query) => query.get('atUuid') === '149')).toBe(true);
    expect(toolbarConfigWrites).toBe(0);

    for (const [type, label] of [
      ['manzil', 'Manzil'],
      ['ruku', 'Ruku'],
      ['hizb', 'Hizb'],
    ] as const) {
      await changeFilter(label);
      const number = divisions(ayatByUuid.get(149)!)[type];
      const row = list.getByRole('button', {
        name: new RegExp(`^${number}\\. ${label} ${number} `),
      });
      const nextRow = list.getByRole('button', {
        name: new RegExp(`^${number + 1}\\. ${label} ${number + 1} `),
      });
      await expect(row).toHaveAttribute('aria-current', 'true');
      if (info.project.name === 'desktop') {
        await nextRow.hover();
        await expect(nextRow).toHaveCSS(
          'background-color',
          mode === 'light' ? 'rgb(222, 222, 222)' : 'rgb(41, 41, 41)'
        );
        await expect(row).toHaveCSS(
          'background-color',
          mode === 'light' ? 'rgb(215, 214, 214)' : 'rgb(59, 59, 59)'
        );
        await page.mouse.move(0, 0);
      }
      const bounds = await row.evaluate((button) => {
        const title = button.firstElementChild!.getBoundingClientRect();
        const count = button.lastElementChild!.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        return {
          top: box.top,
          height: box.height,
          centerOffset: Math.abs(
            title.top + title.height / 2 - (count.top + count.height / 2)
          ),
          gap: count.left - title.right,
          rightPadding: box.right - count.right,
        };
      });
      const next = (await nextRow.boundingBox())!;
      expect(next.y - bounds.top).toBeCloseTo(
        info.project.name === 'mobile' ? 36 : 48
      );
      await expect(row.locator('p').first()).toHaveCSS(
        'font-size',
        info.project.name === 'mobile' ? '12px' : '13px'
      );
      expect(next.height).toBeCloseTo(bounds.height);
      expect(bounds.centerOffset).toBeLessThan(1);
      expect(bounds.gap).toBeGreaterThanOrEqual(8);
      expect(bounds.rightPadding).toBeGreaterThanOrEqual(4);
      if (type === 'manzil') {
        await page.mouse.move(0, 0);
        await expect(list).toHaveScreenshot(
          `quran-compact-divisions-${mode}.png`
        );
      }
    }

    if (info.project.name === 'desktop' && mode === 'light') {
      await changeFilter('Surah');
      const jump = Promise.withResolvers<void>();
      delayedJump = { anchor: 8, release: jump.promise };
      try {
        await list.getByText('2. Al-Baqara', { exact: true }).click();
        await expect
          .poll(() =>
            requests.some(
              (query) =>
                query.get('divisionType') === 'surah' &&
                query.get('divisionNumber') === '2'
            )
          )
          .toBe(true);
        await list.getByText('114. An-Nas', { exact: true }).click();
        await expect(tools.getByText('114:1', { exact: true })).toBeVisible();
      } finally {
        jump.resolve();
        delayedJump = undefined;
      }
      await expect(nas).toBeInViewport();
    }
  });
}

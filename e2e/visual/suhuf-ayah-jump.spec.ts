import { expect, test, type Page } from '@playwright/test';
import { QURAN_AYAH_COUNT } from '../../packages/platform/core/src/reading/quran';
import { mockNunitoSans } from './fixtures/mock-nunito-sans';

test.setTimeout(60_000);

const opening = {
  _id: 'opening',
  uuid: 1,
  name: 'Al-Fatihah',
  meaning: 'The Opening',
  totalAyat: 7,
};
const cow = {
  _id: 'cow',
  uuid: 2,
  name: 'Al-Baqarah',
  meaning: 'The Cow',
  totalAyat: 286,
};
const mankind = {
  _id: 'mankind',
  uuid: 114,
  name: 'An-Nas',
  transliteration: 'An-Nas',
  totalAyat: 6,
};

function passage(uuid: number) {
  const surah =
    uuid === QURAN_AYAH_COUNT
      ? mankind
      : uuid <= opening.totalAyat
        ? opening
        : cow;
  const ayahNumber =
    surah === mankind
      ? mankind.totalAyat
      : surah === opening
        ? uuid
        : uuid - opening.totalAyat;
  return {
    _id: String(uuid),
    uuid,
    surahId: surah._id,
    surahStart: ayahNumber === 1,
    ayahNumber,
    passage: {
      uuid,
      ayahNumber,
      divisions: { surah: surah.uuid, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
      starts: ayahNumber === 1 ? ['surah'] : [],
    },
    content: { text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ' },
  };
}

function translationPassage(uuid: number) {
  const finalSurah = uuid > QURAN_AYAH_COUNT - mankind.totalAyat;
  const row = passage(uuid);
  const ayahNumber = finalSurah
    ? uuid - (QURAN_AYAH_COUNT - mankind.totalAyat)
    : row.ayahNumber;
  const text =
    uuid === 1 || uuid === QURAN_AYAH_COUNT
      ? 'The requested ayah is shown here.'
      : finalSurah
        ? 'A sample translation paragraph continues here. '.repeat(20).trim()
        : 'A sample translation paragraph continues here.';
  return {
    ...row,
    ...(finalSurah && {
      surahId: mankind._id,
      surahStart: ayahNumber === 1,
      ayahNumber,
      passage: {
        ...row.passage,
        ayahNumber,
        divisions: { ...row.passage.divisions, surah: mankind.uuid },
      },
    }),
    content: {
      text,
      footnotes:
        uuid === 1 || uuid === QURAN_AYAH_COUNT
          ? [
              {
                id: 1,
                offset: 13,
                marker: '1',
                text: `<p>A note on the first phrase.</p>${'<p>Additional explanation from the translator.</p>'.repeat(12)}`,
              },
              {
                id: 2,
                offset: text.length,
                marker: '2',
                text: '<p>A note on the last phrase.</p>',
              },
            ]
          : [],
    },
  };
}

async function openReader(
  page: Page,
  mode: 'light' | 'dark',
  initialPage = [passage(97)],
  source: 'indopak' | 'sahih' = 'indopak'
) {
  await mockNunitoSans(page);
  await page.addInitScript((colorMode) => {
    localStorage.setItem('chakra-ui-color-mode', colorMode);
  }, mode);
  const workspace = {
    _id: 'ayah-jump',
    title: 'Quran reading',
    config: {
      panels: [
        {
          direction: 'left',
          active: true,
          fileType: 'reading',
          source,
          activeTabId: `book:${source}`,
          tabs: [{ id: `book:${source}`, fileType: 'reading', source }],
        },
      ],
    },
  };
  const responses: Record<string, unknown> = {
    '/books/quran-recitations': [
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
    '/auth/csrf': { csrfToken: 'visual-test-token' },
    '/user': {
      _id: 'reader',
      name: 'Reader',
      email: 'reader@example.test',
      roles: ['user'],
    },
    '/windows': [],
    '/windows/sada': { open: false },
    '/resources/is-my-files-empty': true,
    '/resources/is-trash-empty': true,
    '/suhuf/ayah-jump': workspace,
    '/suhuf/ayah-jump/config': workspace,
    '/suhuf/quran-reading-preferences': {},
    '/suhuf/annotations': { items: [], nextCursor: null },
    '/books/quran-recitations/7/2': {
      audioUrl: 'https://audio.example.test/2.wav',
      timings: [{ ayah: 90, startMs: 1000, endMs: 10000 }],
    },
    '/books': [
      {
        uuid: source,
        label: source === 'indopak' ? 'The Quran' : 'Saheeh International',
      },
    ],
    '/books/juz': [],
    '/books/surahs': [opening, cow, mankind],
    '/books/quran-structure': {},
  };
  const anchors: number[] = [];
  const failedAnchors = new Set<number>();
  await page.route('http://localhost:4005/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (pathname === '/suhuf/ayah-jump/config') {
      Object.assign(workspace.config, route.request().postDataJSON());
    }
    if (pathname === `/books/${source}`) {
      const atUuid = searchParams.get('atUuid');
      const anchorUuid = atUuid
        ? Number(atUuid)
        : searchParams.get('divisionNumber') === '114'
          ? QURAN_AYAH_COUNT
          : 97;
      if (atUuid && searchParams.get('limit') !== '1') {
        anchors.push(anchorUuid);
        if (failedAnchors.has(anchorUuid))
          return route.fulfill({ status: 503 });
      }
      return route.fulfill({
        json: {
          data:
            atUuid || anchorUuid !== 97
              ? source === 'sahih'
                ? (anchorUuid === 1
                    ? [1, 2, 3, 4, 5, 6, 7, 8, 9]
                    : anchorUuid === QURAN_AYAH_COUNT
                      ? Array.from(
                          { length: mankind.totalAyat },
                          (_, index) =>
                            QURAN_AYAH_COUNT - mankind.totalAyat + index + 1
                        )
                      : [anchorUuid]
                  ).map(translationPassage)
                : [passage(anchorUuid)]
              : initialPage,
          anchorUuid,
          hasNext: false,
        },
      });
    }
    return Object.hasOwn(responses, pathname)
      ? route.fulfill({ json: responses[pathname] })
      : route.fallback();
  });
  await page.goto('/suhuf/ayah-jump', { waitUntil: 'domcontentloaded' });
  const tools = page.getByRole('navigation', { name: 'Reading tools' });
  await expect(tools.getByRole('button', { name: /Jump from/ })).toHaveText(
    '2:90',
    { timeout: 20_000 }
  );
  return { tools, anchors, failedAnchors };
}

test('both Suhuf jump controls reposition text already visible without fetching', async ({
  page,
}) => {
  const initialPage = Array.from({ length: 30 }, (_, index) => {
    const ayah = passage(97 + index);
    return {
      ...ayah,
      content: { text: Array(5).fill(ayah.content.text).join(' ') },
    };
  });
  const { tools, anchors } = await openReader(page, 'light', initialPage);
  const reader = page.getByRole('region', { name: 'Book text' });
  const first = reader
    .locator('[data-reading-ayah="97"] [data-reading-text]')
    .first();
  const target = reader
    .locator('[data-reading-ayah="99"] [data-reading-text]')
    .first();
  await expect(target).toBeInViewport();
  const start = await reader.evaluate((element) => element.scrollTop);
  await first.click();
  await page.getByRole('button', { name: 'Play ayah', exact: true }).click();
  const recitationJump = page.getByRole('button', {
    name: 'Go to Surah 2, ayah 90',
  });
  await expect(recitationJump).toBeVisible();
  await tools.getByRole('button', { name: /Jump from/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Go to ayah' });
  await dialog.getByRole('textbox', { name: 'Ayah' }).fill('92');
  await dialog.getByRole('button', { name: 'Go to ayah', exact: true }).click();
  await expect
    .poll(() => reader.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(start);
  const afterJump = await reader.evaluate((element) => element.scrollTop);
  await expect(target).toBeInViewport();
  await recitationJump.click();
  await expect(first).toBeInViewport();
  await expect
    .poll(() => reader.evaluate((element) => element.scrollTop))
    .toBeLessThan(afterJump);
  expect(anchors).toEqual([]);
});

test('Suhuf restores the main reader footnotes setting after reload', async ({
  page,
}) => {
  await openReader(page, 'dark', [translationPassage(97)], 'sahih');
  const footnotes = page.getByRole('region', { name: 'Translator footnotes' });

  const toggleAndReload = async (open: boolean) => {
    const saved = page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' &&
        new URL(response.url()).pathname === '/suhuf/ayah-jump/config' &&
        Object.values<{ footnotesOpen?: boolean }>(
          response.request().postDataJSON().readingFiles ?? {}
        ).some(({ footnotesOpen }) => footnotesOpen === open)
    );
    await page
      .getByRole('button', { name: open ? 'Show footnotes' : 'Hide footnotes' })
      .click();
    expect((await saved).ok()).toBe(true);
    await page.reload({ waitUntil: 'commit' });
  };

  await expect(footnotes).toBeVisible();
  await toggleAndReload(false);
  await expect(
    page.getByRole('button', { name: 'Show footnotes' })
  ).toBeVisible({ timeout: 15_000 });
  await expect(footnotes).toBeHidden();
  await toggleAndReload(true);
  await expect(footnotes).toBeVisible({ timeout: 15_000 });
});

for (const mode of ['light', 'dark'] as const) {
  test(`Saheeh International reads like a book and jumps to an ayah in ${mode} mode`, async ({
    page,
    hasTouch,
  }, info) => {
    const initialPage = [97, 98, 99, 100].map((uuid) => ({
      ...passage(uuid),
      content: {
        text: 'The translation reads in short, numbered passages. Each passage keeps its place as the reader scrolls.',
      },
    }));
    const { tools, anchors } = await openReader(
      page,
      mode,
      initialPage,
      'sahih'
    );
    const reader = page.getByRole('region', { name: 'Book text' });
    const footnotes = page.getByRole('region', {
      name: 'Translator footnotes',
    });
    await expect(footnotes).toBeVisible();
    const first = reader
      .locator('[data-reading-passage-uuid="97"] [data-reading-text]')
      .first();
    await expect(first).toHaveCSS('font-family', /Georgia/);
    const number = reader.getByLabel('Ayah 90', { exact: true });
    await expect(number).toBeVisible();
    await expect(number).toHaveCSS(
      'font-family',
      await first.evaluate((element) => getComputedStyle(element).fontFamily)
    );
    await expect(number).toHaveCSS(
      'font-size',
      await first.evaluate((element) => getComputedStyle(element).fontSize)
    );
    const numberBox = (await number.boundingBox())!;
    expect(
      (await first.boundingBox())!.x - (numberBox.x + numberBox.width)
    ).toBeGreaterThanOrEqual(15);
    await expect(first).toHaveCSS(
      'color',
      mode === 'dark' ? 'rgb(237, 237, 237)' : 'rgb(32, 32, 32)'
    );
    if (hasTouch) {
      await first.tap();
    } else {
      await first.hover();
      await expect(first).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(41, 41, 41)' : 'rgb(222, 222, 222)'
      );
      const parts = reader.locator(
        '[data-reading-ayah="97"] [data-reading-text]'
      );
      await expect(parts.last()).toHaveCSS(
        'background-color',
        mode === 'dark' ? 'rgb(41, 41, 41)' : 'rgb(222, 222, 222)'
      );
      await first.click();
    }
    await expect
      .poll(() =>
        page.evaluate(() =>
          window.getSelection()?.toString().replace(/\s+/g, ' ').trim()
        )
      )
      .toBe(initialPage[0].content.text);
    expect(
      await first.evaluate(
        (element) => getComputedStyle(element, '::selection').backgroundColor
      )
    ).toBe(mode === 'dark' ? 'rgb(59, 59, 59)' : 'rgb(215, 214, 214)');
    await expect(
      footnotes.getByText('No footnotes for this ayah.')
    ).toBeVisible();
    const connections = page.getByRole('dialog', {
      name: 'Passage connections',
    });
    await expect(connections).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(connections).toBeHidden();
    const jump = tools.getByRole('button', {
      name: 'Jump from Surah 2, Ayah 90',
    });
    if (hasTouch) await jump.tap();
    else await jump.click();
    const dialog = page.getByRole('dialog', { name: 'Go to ayah' });
    await dialog.getByRole('textbox', { name: 'Surah' }).fill('1');
    await dialog.getByRole('textbox', { name: 'Ayah' }).fill('1');
    await dialog
      .getByRole('button', { name: 'Go to ayah', exact: true })
      .click();
    await expect(
      reader.getByRole('heading', { name: 'Al-Fatihah' })
    ).toBeInViewport();
    const openingText = reader
      .locator('[data-reading-passage-uuid="1"] [data-reading-text]')
      .first();
    await expect(openingText).toBeInViewport();
    const subtitle = (await reader.getByText('The Opening').boundingBox())!;
    const divider = (await reader
      .locator('[data-reading-chapter-separator]')
      .first()
      .boundingBox())!;
    const firstLine = (await openingText.boundingBox())!;
    const spaceAbove = divider.y - (subtitle.y + subtitle.height);
    const spaceBelow = firstLine.y - (divider.y + divider.height);
    expect(Math.abs(spaceAbove - spaceBelow)).toBeLessThanOrEqual(3);
    await expect(
      tools.getByRole('button', { name: 'Jump from Surah 1, Ayah 1' })
    ).toBeVisible();
    expect(anchors).toContain(1);
    expect(
      await reader.evaluate(
        (element) => element.scrollWidth <= element.clientWidth
      )
    ).toBe(true);
    const hide = page.getByRole('button', { name: 'Hide footnotes' });
    const show = page.getByRole('button', { name: 'Show footnotes' });
    await expect(
      footnotes.getByText('A note on the first phrase.')
    ).toBeVisible();
    await expect(footnotes.locator('[aria-current="true"]')).toHaveCount(0);
    await hide.click();
    await expect(footnotes).toBeHidden();
    await show.click();
    await expect(
      footnotes.getByText('A note on the last phrase.')
    ).toBeVisible();
    await hide.click();
    const footnoteMarker = reader.getByRole('button', {
      name: 'Read footnote 2 for ayah 1',
    });
    expect((await footnoteMarker.boundingBox())!.width).toBeGreaterThanOrEqual(
      24
    );
    await expect(footnoteMarker).toHaveCSS('font-size', '17px');
    await footnoteMarker.click();
    expect(
      await page.evaluate(() => window.getSelection()?.toString())
    ).not.toContain('The requested');
    const selected = footnotes.getByRole('group', { name: 'Footnote 2' });
    await expect(selected).toHaveAttribute('aria-current', 'true');
    await expect(selected).toBeFocused();
    const notesScroll = footnotes.getByRole('region', {
      name: 'Footnote text',
    });
    expect(
      await notesScroll.evaluate(
        (element) =>
          element.scrollHeight > element.clientHeight && element.scrollTop > 0
      )
    ).toBe(true);
    await expect(selected).toBeInViewport();
    await expect(
      footnotes.getByRole('group', { name: 'Footnote 1' })
    ).not.toHaveAttribute('aria-current', 'true');
    await page
      .getByRole('region', { name: 'Left pane' })
      .screenshot({ path: info.outputPath('saheeh-reading.png') });
    const nextSurah = reader.getByRole('heading', { name: 'Al-Baqarah' });
    await reader.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await nextSurah.scrollIntoViewIfNeeded();
    await expect(nextSurah).toBeInViewport();

    await page.getByRole('button', { name: 'List', exact: true }).click();
    const sidebar = page.getByRole('region', { name: 'Book sidebar' });
    await expect(sidebar).toBeVisible();
    const openSidebar = (await sidebar.boundingBox())!;
    const openFooter = (await footnotes.boundingBox())!;
    expect(openSidebar.y + openSidebar.height).toBeLessThanOrEqual(
      openFooter.y
    );
    expect(openFooter.x).toBeLessThan(openSidebar.x);
    await page
      .getByRole('region', { name: 'Left pane' })
      .screenshot({ path: info.outputPath('saheeh-sidebar-footnotes.png') });
    await page.getByRole('button', { name: /114\. An-Nas/ }).click();
    const last = reader
      .locator(`[data-reading-passage-uuid="${QURAN_AYAH_COUNT}"]`)
      .last();
    await expect(last).toBeInViewport();
    expect(
      await reader.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
        return element.scrollTop;
      })
    ).toBeGreaterThan(0);
    const lastBox = (await last.boundingBox())!;
    const barBox = (await footnotes.boundingBox())!;
    const readerBox = (await reader.boundingBox())!;
    const handleBox = (await hide.boundingBox())!;
    expect(readerBox.y + readerBox.height).toBeCloseTo(barBox.y, 0);
    expect(handleBox.y).toBeLessThan(barBox.y);
    expect(lastBox.y + lastBox.height).toBeLessThan(handleBox.y);
  });

  test(`Suhuf ayah jump validates numeric ranges in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    const { tools, anchors } = await openReader(page, mode);
    await expect(
      page.getByRole('button', { name: 'Hide footnotes' })
    ).toHaveCount(0);
    const trigger = tools.getByRole('button', {
      name: 'Jump from Surah 2, Ayah 90',
    });
    const dialog = page.getByRole('dialog', { name: 'Go to ayah' });
    const surah = dialog.getByRole('textbox', { name: 'Surah' });
    const ayah = dialog.getByRole('textbox', { name: 'Ayah' });
    const confirm = dialog.getByRole('button', {
      name: 'Go to ayah',
      exact: true,
    });
    const discard = dialog.getByRole('button', { name: 'Discard changes' });
    const expectCompactFields = async () => {
      const label = (await dialog
        .getByText('Surah', { exact: true })
        .boundingBox())!;
      const input = (await surah.boundingBox())!;
      const action = (await confirm.boundingBox())!;
      expect(input.y - (label.y + label.height)).toBeLessThanOrEqual(4.5);
      expect(
        Math.abs(action.y + action.height / 2 - (input.y + input.height / 2))
      ).toBeLessThanOrEqual(0.5);
    };

    if (testInfo.project.use.hasTouch) await trigger.tap();
    else await trigger.click();
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(surah).toBeFocused();
    await expect(surah).toHaveAttribute('inputmode', 'numeric');
    await expect(ayah).toHaveAttribute('inputmode', 'numeric');
    await expect(surah).toHaveValue('2');
    await expect(ayah).toHaveValue('90');
    await expect(confirm).toBeEnabled();
    await expectCompactFields();
    await dialog.screenshot({ path: testInfo.outputPath('ayah-jump.png') });

    for (const field of [surah, ayah]) {
      const original = await field.inputValue();
      for (const input of ['e', 'A', '-', '+', '.']) {
        await field.press(input);
        await expect(field).toHaveValue(original);
      }
      for (const input of ['-1', '2e3', '1.5', '1a', ' 2']) {
        await field.fill(input);
        await expect(field).toHaveValue(original);
      }
    }

    await surah.fill('');
    await expect(confirm).toBeDisabled();
    await expect(dialog.getByText('Use 1–114')).toBeHidden();
    await ayah.focus();
    await expect(surah).toHaveAccessibleDescription('Use 1–114');
    for (const invalid of ['0', '115', '9999999999999999999999']) {
      await surah.fill(invalid);
      await expect(surah).toHaveAccessibleDescription('Use 1–114');
      await expect(confirm).toBeDisabled();
    }
    await surah.fill('3');
    await expect(surah).toHaveAccessibleDescription('Unavailable');
    await expect(confirm).toBeDisabled();
    await surah.fill('114');
    await expect(ayah).toHaveValue('90');
    await expect(ayah).toHaveAccessibleDescription('Use 1–6');
    await ayah.fill('6');
    await expect(confirm).toBeEnabled();
    await ayah.fill('7');
    await expect(ayah).toHaveAccessibleDescription('Use 1–6');
    await surah.fill('1');
    await expect(confirm).toBeEnabled();
    await ayah.fill('8');
    await expect(ayah).toHaveAccessibleDescription('Use 1–7');
    await ayah.fill('0');
    await expect(confirm).toBeDisabled();
    await surah.fill('2');
    await ayah.fill('');
    await expect(confirm).toBeDisabled();
    await expect(dialog.getByText('Use 1–286')).toBeHidden();
    await surah.focus();
    await expect(ayah).toHaveAccessibleDescription('Use 1–286');
    await ayah.fill('0286');
    await expect(confirm).toBeEnabled();
    await ayah.fill('287');
    await expect(ayah).toHaveAccessibleDescription('Use 1–286');
    await surah.fill('115');
    await expect(surah).toHaveCSS(
      'border-top-color',
      mode === 'dark' ? 'rgb(252, 129, 129)' : 'rgb(229, 62, 62)'
    );
    await surah.fill('2');
    await expect(ayah).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expectCompactFields();
    await dialog.screenshot({
      path: testInfo.outputPath('ayah-jump-error.png'),
    });
    await ayah.press('Enter');
    await expect(dialog).toBeVisible();
    await discard.click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'none');

    await tools.getByRole('button', { name: 'Decrease text size' }).focus();
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(surah).toHaveValue('2');
    await expect(ayah).toHaveValue('90');
    await surah.fill('1');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS('outline-style', 'solid');
    await trigger.click();
    await ayah.fill('286');
    await page
      .getByRole('region', { name: 'Book text' })
      .click({ position: { x: 12, y: 12 } });
    await expect(dialog).toBeHidden();
    await trigger.click();
    await expect(ayah).toHaveValue('90');
    expect(anchors).toEqual([]);
  });
}

test('Suhuf fetches an ayah on confirmation and returns to an offscreen recitation', async ({
  page,
}) => {
  const { tools, anchors, failedAnchors } = await openReader(page, 'light');
  const reader = page.getByRole('region', { name: 'Book text' });
  const recitationJump = page.getByRole('button', {
    name: 'Go to Surah 2, ayah 90',
  });
  const dialog = page.getByRole('dialog', { name: 'Go to ayah' });
  const surah = dialog.getByRole('textbox', { name: 'Surah' });
  const ayah = dialog.getByRole('textbox', { name: 'Ayah' });
  const position = tools.getByRole('button', { name: /Jump from/ });
  await reader.locator('[data-reading-ayah="97"] [data-reading-text]').click();
  await page.getByRole('button', { name: 'Play ayah', exact: true }).click();
  await expect(recitationJump).toBeVisible();
  await recitationJump.click();
  await position.click();
  await dialog.getByRole('button', { name: 'Go to ayah', exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(anchors).toEqual([]);

  await position.click();
  await ayah.fill('286');
  await dialog.getByRole('button', { name: 'Go to ayah', exact: true }).click();
  await expect(position).toHaveText('2:286');
  expect(anchors).toEqual([293]);
  await expect(reader.locator('[data-reading-passage-uuid="97"]')).toHaveCount(
    0
  );

  await recitationJump.click();
  await expect(position).toHaveText('2:90');
  expect(anchors).toEqual([293, 97]);

  await position.click();
  await surah.fill('1');
  await ayah.fill('7');
  await ayah.press('Enter');
  await expect(position).toHaveText('1:7');
  expect(anchors).toEqual([293, 97, 7]);

  await recitationJump.click();
  await expect(position).toHaveText('2:90');
  expect(anchors).toEqual([293, 97, 7]);

  await page.getByRole('button', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: /114\. An-Nas/ }).click();
  await expect(position).toHaveText('114:6');

  const retry = reader.getByRole('button', { name: 'Retry loading text' });
  failedAnchors.add(97);
  await recitationJump.click();
  await expect(retry).toBeVisible({ timeout: 20_000 });
  expect(anchors.slice(3).every((uuid) => uuid === 97)).toBe(true);
  failedAnchors.delete(97);
  await retry.click();
  await expect(position).toHaveText('2:90');
  expect(anchors.at(-1)).toBe(97);

  const beforePopoverRetry = anchors.length;
  failedAnchors.add(7);
  await position.click();
  await surah.fill('1');
  await ayah.fill('7');
  await ayah.press('Enter');
  await expect(retry).toBeVisible({ timeout: 20_000 });
  expect(anchors.slice(beforePopoverRetry).every((uuid) => uuid === 7)).toBe(
    true
  );
  failedAnchors.delete(7);
  await retry.click();
  await expect(position).toHaveText('1:7');
  expect(anchors.at(-1)).toBe(7);
});

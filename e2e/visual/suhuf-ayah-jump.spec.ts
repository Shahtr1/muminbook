import { expect, test, type Page } from '@playwright/test';
import { QURAN_AYAH_COUNT } from '../../packages/platform/core/src/quran';
import { mockNunitoSans } from './fixtures/mock-nunito-sans';

test.setTimeout(60_000);

const opening = { _id: 'opening', uuid: 1, name: 'Al-Fatihah', totalAyat: 7 };
const cow = { _id: 'cow', uuid: 2, name: 'Al-Baqarah', totalAyat: 286 };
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

async function openReader(
  page: Page,
  mode: 'light' | 'dark',
  initialPage = [passage(97)]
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
          source: 'indopak',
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
    '/books/quran-recitations/7/2': {
      audioUrl: 'https://audio.example.test/2.wav',
      timings: [{ ayah: 90, startMs: 1000, endMs: 10000 }],
    },
    '/books': [{ uuid: 'indopak', label: 'The Quran' }],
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
    if (pathname === '/books/indopak') {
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
            atUuid || anchorUuid !== 97 ? [passage(anchorUuid)] : initialPage,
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

for (const mode of ['light', 'dark'] as const) {
  test(`Suhuf ayah jump validates numeric ranges in ${mode} mode`, async ({
    page,
  }, testInfo) => {
    const { tools, anchors } = await openReader(page, mode);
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

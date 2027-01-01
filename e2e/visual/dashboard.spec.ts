import { expect, test, type Page } from '@playwright/test';
import { dashboardBooks } from './fixtures/dashboard-books';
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
  test(`dashboard cues a hidden Quran translation in ${mode} mode`, async ({
    page,
  }, info) => {
    const ayah = dailyPassages.ayah.ayat[0];
    const shortTranslation = 'Short prayer translation fixture.';
    await sadaSession(page, {
      '/books/quran-dashboard': {
        ...dailyPassages,
        ayah: {
          ...dailyPassages.ayah,
          ayat: [{ ...ayah, text: Array(12).fill(ayah.text).join(' ') }],
        },
        dua: {
          ...dailyPassages.dua,
          ayat: [
            {
              ...dailyPassages.dua.ayat[0],
              text: ayah.text,
              translation: shortTranslation,
            },
          ],
        },
      },
    });
    await page.addInitScript(
      (theme) => localStorage.setItem('chakra-ui-color-mode', theme),
      mode
    );
    await page.goto('/dashboard');
    const card = page.locator('[data-dashboard-card="ayah"]');
    const viewport = card.getByRole('region', {
      name: 'Quran passage and translation',
    });
    const cue = card.getByText('Scroll to translation', { exact: true });
    const translation = card.getByText(ayah.translation);

    await expect(cue).toBeVisible();
    const footer = (await card.locator('footer').boundingBox())!;
    const cueBox = (await cue.boundingBox())!;
    const viewportBox = (await viewport.boundingBox())!;
    expect(cueBox.y - viewportBox.y - viewportBox.height).toBeCloseTo(3);
    expect(footer.y - cueBox.y - cueBox.height).toBeCloseTo(3);
    await expect(
      card.getByRole('button', { name: 'Scroll to translation' })
    ).toHaveCount(0);
    const screenshot = info.outputPath('translation-scroll-cue.png');
    await card.screenshot({ path: screenshot });
    await info.attach('Quran translation scroll cue', {
      path: screenshot,
      contentType: 'image/png',
    });
    await expect(translation).not.toBeInViewport();
    await viewport.press('End');
    await expect(translation).toBeInViewport();
    await expect(cue).toHaveCount(0);
    await expect(viewport).toBeFocused();

    await viewport.evaluate((element) => (element.scrollTop = 0));
    await expect(cue).toBeVisible();
    await card.getByRole('button', { name: 'Daily Dua' }).click();
    await expect(card.getByText(shortTranslation)).toBeInViewport();
    await expect(cue).toHaveCount(0);
  });

  test(`dashboard greeting and bounded tiles fit in ${mode} mode`, async ({
    page,
  }, info) => {
    info.setTimeout(60_000);
    await sadaSession(page, {
      ...dashboardBooks,
      '/books/quran-dashboard': dailyPassages,
    });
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
    await expect(greeting).toHaveCSS('font-family', /Quattrocento/u);
    await expect(main.locator('.dashboard-date')).toHaveCSS(
      'font-family',
      /Geist/u
    );
    await page.evaluate(() => document.fonts.ready);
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
    await expect(main.locator('[data-dashboard-card]')).toHaveCount(8);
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
    const qiblaTitle = await qibla.getByRole('heading').boundingBox();
    const dial = qibla.locator('.dashboard-compass');
    const dialBounds = (await dial.boundingBox())!;
    const qiblaStatus = (await qibla
      .getByText('Find direction')
      .boundingBox())!;
    await expect(dial).toHaveCSS('box-shadow', /inset/);
    await expect(dial).toHaveCSS(
      'background-image',
      mode === 'light' ? /rgb\(237, 242, 247\)/ : /rgb\(45, 55, 72\)/
    );
    await expect(dial.locator('[data-direction="N"]')).toHaveCSS(
      'color',
      mode === 'dark' ? 'rgb(106, 226, 217)' : 'rgb(22, 101, 97)'
    );
    expect(grip!.y - card!.y).toBeLessThan(12);
    expect(card!.x + card!.width - (grip!.x + grip!.width)).toBeLessThan(12);
    expect(dialBounds.width).toBeGreaterThanOrEqual(
      info.project.use.hasTouch ? 82 : 112
    );
    expect(dialBounds.x + dialBounds.width / 2).toBeCloseTo(
      card!.x + card!.width / 2,
      0
    );
    expect(dialBounds.y - qiblaTitle!.y - qiblaTitle!.height).toBeGreaterThan(
      5
    );
    expect(qiblaStatus.y - dialBounds.y - dialBounds.height).toBeGreaterThan(5);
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
    const shelf = main.locator('[data-dashboard-card="favourites"]');
    const quran = main.locator('[data-dashboard-card="ayah"]');
    const shelfHeading = shelf.getByRole('heading', {
      name: 'Favourite Books',
    });
    const quranHeading = quran.getByRole('heading', { name: 'Quran & Duas' });
    const headingStart = (heading: HTMLElement) => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      return range.getBoundingClientRect().left;
    };
    expect(await shelfHeading.evaluate(headingStart)).toBeCloseTo(
      await quranHeading.evaluate(headingStart),
      0
    );
    await expect(
      shelf.getByRole('button', { name: 'The Holy Quran' })
    ).toHaveAttribute('data-featured', 'true');
    await expect(shelf.locator('img').first()).toBeVisible();
    const shelfTile = (await shelf.boundingBox())!;
    const quranTile = (await quran.boundingBox())!;
    const qiblaTile = (await qibla.boundingBox())!;

    expect(sadaTile!.width).toBeCloseTo(prayerTile!.width, 0);
    expect(sadaTile!.height).toBe(prayerTile!.height);
    expect(shelfTile.x).toBe(quranTile.x);
    expect(shelfTile.width).toBe(quranTile.width);
    expect(shelfTile.y).toBe(
      quranTile.y + quranTile.height + (info.project.use.hasTouch ? 12 : 18)
    );
    expect(familyTile!.y).toBe(suhufTile!.y);
    expect(filesTile!.width).toBeCloseTo(suhufTile!.width, 0);
    expect(familyTile!.width).toBeCloseTo(suhufTile!.width, 0);

    if (info.project.use.hasTouch) {
      expect(sadaTile!.y).toBe(prayerTile!.y);
      expect(sadaTile!.x - prayerTile!.x - prayerTile!.width).toBeCloseTo(12);
      expect(quranTile.y).toBe(prayerTile!.y + prayerTile!.height + 12);
      expect(shelfTile.height).toBeLessThan(quranTile.height);
      expect(suhufTile!.height).toBeLessThanOrEqual(90);
      expect(qiblaTile.x).toBe(shelfTile.x);
      expect(qiblaTile.y).toBe(shelfTile.y + shelfTile.height + 12);
      expect(suhufTile!.y).toBe(qiblaTile.y);
      expect(suhufTile!.x).toBeCloseTo(qiblaTile.x + qiblaTile.width + 12, 0);
      expect(familyTile!.x).toBeCloseTo(
        suhufTile!.x + suhufTile!.width + 12,
        0
      );
      expect(filesTile!.x).toBe(suhufTile!.x);
      expect(filesTile!.y).toBe(suhufTile!.y + suhufTile!.height + 12);
      expect(filesTile!.y + filesTile!.height).toBe(
        qiblaTile.y + qiblaTile.height
      );
    } else {
      expect(sadaTile!.x).toBe(prayerTile!.x);
      expect(sadaTile!.y).toBe(prayerTile!.y + prayerTile!.height + 18);
      expect(prayerTile!.x).toBeLessThan(quranTile.x);
      expect(shelfTile.height).toBe(quranTile.height);
      expect(qiblaTile.x).toBe(sadaTile!.x);
      expect(qiblaTile.width).toBe(sadaTile!.width);
      expect(qiblaTile.y).toBe(sadaTile!.y + sadaTile!.height + 18);
      expect(suhufTile!.x).toBe(qiblaTile.x);
      expect(suhufTile!.y).toBe(qiblaTile.y + qiblaTile.height + 18);
      expect(filesTile!.y).toBe(suhufTile!.y);
      expect(filesTile!.x).toBeCloseTo(suhufTile!.x + suhufTile!.width + 18, 0);
      expect(familyTile!.x).toBeCloseTo(
        filesTile!.x + filesTile!.width + 18,
        0
      );
      expect(familyTile!.x + familyTile!.width).toBeCloseTo(
        qiblaTile.x + qiblaTile.width,
        0
      );
    }
    const player = main.getByRole('region', {
      name: 'vertical playback widget',
    });
    const track = player.getByText('Al-Baqarah', { exact: true });
    const reciter = player.getByText(
      'Mishari Rashid al-`Afasy · Murattal · Hafs'
    );
    for (const name of [track, reciter]) {
      await expect(name).toBeVisible();
      await expect(name).toHaveCSS('white-space', 'nowrap');
      await expect(name).toHaveCSS('text-overflow', 'ellipsis');
    }
    await expect(player).toHaveCSS('--sada-control', '#d5edb3');
    await expect(
      main.locator('[data-dashboard-card="sada"] [data-sada-mark]')
    ).toHaveCSS(
      'color',
      mode === 'dark' ? 'rgb(213, 237, 179)' : 'rgb(69, 104, 44)'
    );
    const playerBounds = (await player.boundingBox())!;
    for (const timestamp of await player
      .locator('.playback-elapsed, .playback-duration')
      .all()) {
      await expect(timestamp).toBeVisible();
      const bounds = (await timestamp.boundingBox())!;
      expect(bounds.x - sadaTile!.x).toBeGreaterThanOrEqual(12);
      expect(
        sadaTile!.x + sadaTile!.width - bounds.x - bounds.width
      ).toBeGreaterThanOrEqual(12);
      expect(
        sadaTile!.y + sadaTile!.height - bounds.y - bounds.height
      ).toBeGreaterThanOrEqual(12);
      expect(
        bounds.y + bounds.height - playerBounds.y - playerBounds.height
      ).toBeLessThanOrEqual(0.5);
    }
    await main.getByRole('button', { name: 'Daily Dua' }).click();
    await expect(
      main.getByText('Al-Baqarah 2:201', { exact: false })
    ).toBeVisible();
    const quranCard = main.locator('[data-dashboard-card="ayah"]');
    if (info.project.use.hasTouch) {
      const passage = quranCard.locator('[data-dashboard-scroll]');
      expect(
        await passage.evaluate((el) => el.scrollHeight - el.clientHeight)
      ).toBeLessThanOrEqual(1);
    }
    const footer = quranCard.locator('footer');
    const citation = (await footer.locator('p').boundingBox())!;
    const action = (await footer
      .getByRole('button', { name: 'Read in Suhuf' })
      .boundingBox())!;
    const footerBounds = (await footer.boundingBox())!;
    expect(
      Math.min(citation.y, action.y) - footerBounds.y
    ).toBeGreaterThanOrEqual(info.project.use.hasTouch ? 8 : 12);
    expect(
      citation.y + citation.height <= action.y ||
        citation.x + citation.width + 15 <= action.x
    ).toBe(true);
    await expect(main.getByText('Open Suhuf', { exact: true })).toHaveCount(0);
    const shelfPath = info.outputPath('favourite-books.png');
    await shelf.screenshot({ path: shelfPath, animations: 'disabled' });
    await info.attach('Favourite books', {
      path: shelfPath,
      contentType: 'image/png',
    });
    await greeting.scrollIntoViewIfNeeded();
    const path = info.outputPath('dashboard.png');
    await page.screenshot({ path, fullPage: true });
    await info.attach('Dashboard', { path, contentType: 'image/png' });

    const openSada = main.getByRole('button', { name: 'Sada', exact: true });
    await expect(
      player.getByRole('button', { name: 'Play', exact: true })
    ).toBeEnabled();
    await expect(
      player.getByRole('slider', { name: 'Playback position' })
    ).toBeVisible();
    const duration = player.getByRole('button', {
      name: 'Show time remaining',
    });
    if (info.project.use.hasTouch) await duration.tap();
    else await duration.click();
    await expect(duration).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL('/dashboard');
    const position = { x: 25, y: 20 };
    if (info.project.use.hasTouch) await openSada.tap({ position });
    else await openSada.click({ position });
    await expect(page).toHaveURL(/\/sada(?:\?|$)/u);
  });
}

test('Sada keeps its transport disabled before a recitation is selected', async ({
  page,
}) => {
  await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
  await page.goto('/dashboard');
  const player = page.getByRole('region', { name: 'vertical playback widget' });
  await expect(player.getByText('No recitation selected')).toBeVisible();
  for (const name of ['Previous recitation', 'Play', 'Next recitation']) {
    await expect(
      player.getByRole('button', { name, exact: true })
    ).toBeDisabled();
  }
  await page.getByRole('button', { name: 'Sada', exact: true }).press('Enter');
  await expect(page).toHaveURL(/\/sada(?:\?|$)/u);
});

test('favourite books preview in 3D and open the Library workspace chooser', async ({
  page,
  context,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await sadaSession(page, {
    ...dashboardBooks,
    '/books/quran-dashboard': dailyPassages,
    '/suhuf/books/indopak/workspaces': [
      { id: 'quran-study', title: 'Quran study' },
    ],
    '/suhuf/books/ibn-kathir/workspaces': [
      { id: 'study', title: 'Tafsir study' },
    ],
  });
  await page.goto('/dashboard');
  const shelf = page.getByRole('group', { name: 'Favourite books shelf' });
  const first = shelf.getByRole('button', { name: 'The Holy Quran' });
  const tafsir = shelf.getByRole('button', { name: 'Ibn Kathir — Abridged' });
  await shelf.scrollIntoViewIfNeeded();
  await expect(first).toHaveAttribute('data-featured', 'true');
  await expect(tafsir.locator('.favourite-bookshelf-cover')).toHaveCSS(
    'box-shadow',
    /rgba/
  );
  const spine = tafsir.locator('.favourite-bookshelf-spine img');
  await expect(spine).toHaveAttribute(
    'src',
    /book-spines\/ibn-kathir-cover\.webp/u
  );
  await expect
    .poll(() =>
      spine.evaluate(
        (image: HTMLImageElement) =>
          image.complete &&
          image.naturalWidth > 0 &&
          image.naturalHeight > image.naturalWidth
      )
    )
    .toBe(true);
  const edges = await first.evaluate((element) =>
    ['.favourite-bookshelf-spine', '.favourite-bookshelf-cover'].map(
      (selector) => {
        const { top, bottom } = element
          .querySelector(selector)!
          .getBoundingClientRect();
        return { top, bottom };
      }
    )
  );
  expect(edges[0].top).toBeCloseTo(edges[1].top);
  expect(edges[0].bottom).toBeCloseTo(edges[1].bottom);

  await expect(shelf.getByRole('button')).toHaveCount(6);
  const booksFit = () =>
    shelf.evaluate((track) => {
      const shelfBounds = track.getBoundingClientRect();
      return [...track.querySelectorAll('button')].every((button) => {
        const face = button.querySelector(
          button.hasAttribute('data-featured')
            ? '.favourite-bookshelf-cover'
            : '.favourite-bookshelf-spine'
        )!;
        const bounds = face.getBoundingClientRect();
        return (
          bounds.left >= shelfBounds.left && bounds.right <= shelfBounds.right
        );
      });
    });
  await expect.poll(booksFit).toBe(true);

  if (info.project.use.hasTouch) {
    await first.locator('.favourite-bookshelf-cover').tap();
    const quranDialog = page.getByRole('dialog', {
      name: 'Open The Holy Quran',
    });
    await expect(
      quranDialog.getByRole('button', { name: 'Go to Quran study' })
    ).toBeVisible();
    await quranDialog.getByRole('button', { name: 'Cancel' }).tap();
    await expect(quranDialog).toBeHidden();
    await shelf.scrollIntoViewIfNeeded();
    const touch = await context.newCDPSession(page);
    const swipe = async (direction: -1 | 1) => {
      const box = (await shelf.boundingBox())!;
      const x = Math.round(box.x + box.width / 2);
      const y = Math.round(box.y + box.height / 2);
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y }],
      });
      for (const distance of [20, 40, 65]) {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + direction * distance, y }],
        });
      }
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
    };
    await swipe(-1);
    await expect(tafsir).toHaveAttribute('data-featured', 'true');
    await swipe(-1);
    await expect(
      shelf.getByRole('button', { name: 'Saheeh International' })
    ).toHaveAttribute('data-featured', 'true');
    await swipe(1);
    await expect(tafsir).toHaveAttribute('data-featured', 'true');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  } else {
    await tafsir.hover();
    await expect(tafsir).toHaveAttribute('data-featured', 'true');
    await first.focus();
    await expect(first).toHaveAttribute('data-featured', 'true');
    await tafsir.focus();
    await tafsir.press('Enter');
    const dialog = page.getByRole('dialog', {
      name: 'Open Ibn Kathir — Abridged',
    });
    await expect(
      dialog.getByRole('button', { name: 'Go to Tafsir study' })
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
  await expect.poll(booksFit).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(tafsir.locator('.favourite-bookshelf-volume')).toHaveCSS(
    'transition-duration',
    '0s'
  );
});

test('the favourite books card gives loading and retry their full content area', async ({
  page,
}) => {
  await sadaSession(page, dashboardBooks);
  const gate = Promise.withResolvers<void>();
  let fail = true;
  await page.route('**/books/favourites', async (route) => {
    if (!fail)
      return route.fulfill({ json: dashboardBooks['/books/favourites'] });
    await gate.promise;
    return route.fulfill({ status: 404, json: { message: 'Unavailable' } });
  });
  await page.goto('/dashboard');
  const card = page.locator('[data-dashboard-card="favourites"]');
  const title = card.getByRole('heading', { name: 'Favourite Books' });
  const loader = card.getByRole('status', { name: 'Loading favourite books' });
  await loader.scrollIntoViewIfNeeded();
  const cardBox = (await card.boundingBox())!;
  const titleBox = (await title.boundingBox())!;
  const loadingBox = (await loader.boundingBox())!;
  expect(loadingBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height);
  expect(loadingBox.height).toBeGreaterThan(cardBox.height / 2);
  expect(loadingBox.x + loadingBox.width / 2).toBeCloseTo(
    cardBox.x + cardBox.width / 2
  );
  gate.resolve();
  const retry = card.getByRole('button', { name: 'Retry loading page' });
  await expect(retry).toBeVisible();
  fail = false;
  await retry.click();
  await expect(
    card.getByRole('button', { name: 'The Holy Quran' })
  ).toBeVisible();
});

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
    (el) => (el as HTMLElement).style.gridArea
  );
  await move.press('Enter');
  await move.press('ArrowUp');
  await move.press('Enter');
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.gridArea))
    .not.toBe(before);
  const after = await card.evaluate((el) => (el as HTMLElement).style.gridArea);
  await page.reload();
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.gridArea))
    .toBe(after);
  await page.getByRole('button', { name: 'Reset dashboard layout' }).click();
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.gridArea))
    .toBe(before);
});

test('dashboard drag moves a shortcut into an occupied slot without overlapping', async ({
  page,
  context,
}, info) => {
  await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
  await page.goto('/dashboard');
  const card = page.locator('[data-dashboard-card="suhuf"]');
  const target = page.locator('[data-dashboard-card="files"]');
  await card.scrollIntoViewIfNeeded();
  const before = await card.evaluate(
    (el) => (el as HTMLElement).style.gridArea
  );
  const box = (await card.boundingBox())!;
  const destination = (await target.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const drop = {
    x: destination.x + destination.width / 2,
    y: destination.y + destination.height / 2,
  };
  if (info.project.name === 'mobile') {
    const touch = await context.newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    await expect(card).toHaveAttribute('data-moving', 'true');
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [drop],
    });
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(drop.x, drop.y, { steps: 8 });
    await page.mouse.up();
  }
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.gridArea))
    .not.toBe(before);
  const overlaps = () =>
    page.locator('[data-dashboard-card]').evaluateAll((tiles) => {
      const bounds = tiles.map((tile) => tile.getBoundingClientRect());
      return bounds.some((a, index) =>
        bounds
          .slice(index + 1)
          .some(
            (b) =>
              a.left < b.right &&
              a.right > b.left &&
              a.top < b.bottom &&
              a.bottom > b.top
          )
      );
    });
  await expect.poll(overlaps).toBe(false);
  const after = await card.evaluate((el) => (el as HTMLElement).style.gridArea);
  await page.reload();
  await expect
    .poll(() => card.evaluate((el) => (el as HTMLElement).style.gridArea))
    .toBe(after);
  await expect.poll(overlaps).toBe(false);
});

test.describe('Touch scrolling', () => {
  test.use({ isMobile: true });

  test('a swipe over the Quran passage scrolls the mobile dashboard', async ({
    page,
    context,
  }, info) => {
    test.skip(!info.project.use.hasTouch, 'Requires touch input');
    await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
    await page.goto('/dashboard');
    const passage = page.locator('[data-dashboard-scroll]');
    await expect(passage).toBeVisible();
    await expect(passage).toHaveCSS('overscroll-behavior-y', 'auto');
    const bounds = (await passage.boundingBox())!;
    const x = Math.round(bounds.x + bounds.width / 2);
    const y = Math.round(bounds.y + bounds.height / 2);
    const touch = await context.newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (const distance of [25, 50, 90, 120, 160]) {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y - distance }],
      });
    }
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect
      .poll(async () => (await passage.boundingBox())!.y)
      .toBeLessThan(bounds.y - 30);
  });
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
  await page.addInitScript(
    (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
    info.project.use.hasTouch ? 'light' : 'dark'
  );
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
  await page.keyboard.press('Escape');
  const qibla = page.locator('[data-dashboard-card="qibla"]');
  await expect(qibla.getByText('119° from true north')).toBeVisible();
  const needle = qibla.locator('.dashboard-compass-needle');
  await expect(needle).toBeVisible();
  const marker = qibla.locator('.dashboard-compass-bearing-marker');
  await expect(marker.locator('.dashboard-compass-kaaba')).toBeVisible();
  await expect(needle).toHaveCSS('transform', /^matrix\(-0\.48/);
  await expect(marker).toHaveCSS('transform', /^matrix\(-0\.48/);
  const cardPath = info.outputPath('qibla-card.png');
  await qibla.screenshot({ path: cardPath });
  await info.attach('Qibla card', { path: cardPath, contentType: 'image/png' });
  await qibla.getByRole('button', { name: 'Compass' }).click();
  const compass = page.getByRole('dialog', { name: 'Qibla compass' });
  const bearing = compass.getByText('119.01° from true north');
  await expect(bearing).toBeVisible();
  await expect(compass.getByText('About 4,792 km to the Kaaba')).toBeVisible();
  const dialBounds = (await compass
    .locator('.dashboard-compass')
    .boundingBox())!;
  const bearingBounds = (await bearing.boundingBox())!;
  expect(bearingBounds.y - dialBounds.y - dialBounds.height).toBeGreaterThan(
    14
  );
  const compassPath = info.outputPath('qibla.png');
  await compass.screenshot({ path: compassPath });
  await info.attach('Qibla', { path: compassPath, contentType: 'image/png' });
});

async function mockAndroidPrayers(page: Page, launchDestination?: string) {
  await page.addInitScript((destination) => {
    type Reading = {
      degrees?: number;
      accuracy?: number;
      calibrate?: boolean;
      level?: boolean;
      interference?: boolean;
    };
    let heading: ((reading: Reading) => void) | undefined;
    window.addEventListener('fixture-heading', (event) => {
      const value = (event as CustomEvent<Reading | number>).detail;
      heading?.(typeof value === 'number' ? { degrees: value } : value);
    });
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
            name: 'WidgetNavigation',
            methods: methods('getLaunchDestination'),
          },
          {
            name: 'MuminbookPrayers',
            methods: methods('getState', 'stopPreview'),
          },
          { name: 'RecitationDownloads', methods: methods('status') },
          { name: 'RecitationMedia', methods: methods('publish') },
          {
            name: 'Geolocation',
            methods: methods(
              'checkPermissions',
              'requestPermissions',
              'getCurrentPosition'
            ),
          },
          { name: 'MuminbookQiblaCompass', methods: methods('start', 'stop') },
        ],
        nativeCallback: (
          plugin: string,
          _method: string,
          _options: unknown,
          callback: typeof heading
        ) => {
          if (plugin === 'MuminbookQiblaCompass') heading = callback;
          return 'test-listener';
        },
        nativePromise: async (plugin: string, method: string) => {
          if (
            plugin === 'WidgetNavigation' &&
            method === 'getLaunchDestination'
          ) {
            return { destination };
          }
          if (plugin === 'Geolocation') {
            if (method === 'checkPermissions')
              return { coarseLocation: 'prompt' };
            if (method === 'requestPermissions')
              return { coarseLocation: 'granted' };
            if (method === 'getCurrentPosition')
              return { coords: { latitude: 51.5, longitude: -0.1 } };
          }
          if (plugin === 'MuminbookQiblaCompass' && method === 'start') {
            heading?.({ degrees: 100 });
            return { available: true };
          }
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
  }, launchDestination);
}

test('the Android Adhan widget opens Prayers without an account', async ({
  page,
}) => {
  await sadaSession(page, { '/user': null });
  await mockAndroidPrayers(page, 'prayers');
  await page.goto('/login');
  await expect(page).toHaveURL('/prayers');
  await expect(page).toHaveTitle('Prayers');
  await expect(
    page.getByRole('button', { name: 'Prayer settings' })
  ).toBeVisible();
});

test('the Android Qibla widget and offline shortcut open the same dialog', async ({
  page,
}) => {
  await sadaSession(page, { '/user': null });
  await mockAndroidPrayers(page, 'qibla');
  await page.goto('/login');
  const dialog = page.getByRole('dialog', { name: 'Qibla compass' });
  await expect(
    dialog.getByText('119.01° from true north · London')
  ).toBeVisible();
  await expect(page).toHaveURL('/login');
  await dialog.getByRole('button', { name: 'Use my location' }).click();
  await expect(dialog.getByText('Turn right 19°')).toBeVisible();
  await expect(dialog.getByText('About 4,792 km to the Kaaba')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page
    .getByRole('navigation', { name: 'Available offline' })
    .getByRole('button', { name: 'Qibla compass' })
    .click();
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL('/login');
});

test('the Android dashboard Adhan tile opens the existing prayer alarms', async ({
  page,
}) => {
  await sadaSession(page, { '/books/quran-dashboard': dailyPassages });
  await mockAndroidPrayers(page);
  await page.goto('/dashboard');
  const main = page.getByRole('main');
  await expect(
    main.getByRole('heading', { name: 'Adhan', exact: true })
  ).toHaveCount(1);
  await expect(
    main.getByRole('heading', { name: 'Next Prayer', exact: true })
  ).toHaveCount(0);
  await expect(main.getByText('119° from true north')).toBeVisible();
  await main.getByRole('button', { name: 'Compass', exact: true }).click();
  const compass = page.getByRole('dialog', { name: 'Qibla compass' });
  await compass.getByRole('button', { name: 'Use my location' }).click();
  await expect(compass.getByText('Turn right 19°')).toBeVisible();
  const needle = compass.locator('.dashboard-compass-needle');
  const marker = compass.locator('.dashboard-compass-bearing-marker');
  const face = compass.locator('.dashboard-compass-face');
  const angle = (element: Element) => {
    const matrix = new DOMMatrix(getComputedStyle(element).transform);
    return (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
  };
  await expect.poll(() => marker.evaluate(angle)).toBeCloseTo(19.01, 1);
  await expect.poll(() => needle.evaluate(angle)).toBeCloseTo(0);
  await expect.poll(() => face.evaluate(angle)).toBeCloseTo(-100);
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('fixture-heading', { detail: 119.01102491935211 })
    )
  );
  await expect(compass.getByText('Facing Qibla')).toBeVisible();
  await expect.poll(() => marker.evaluate(angle)).toBeCloseTo(0);
  await page.keyboard.press('Escape');
  await expect(compass).toBeHidden();
  await main.getByRole('link', { name: 'Prayer alarms' }).click();
  await expect(page).toHaveURL('/prayers');
  await expect(
    page.getByRole('heading', { name: 'Prayers', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Prayer settings' })
  ).toBeVisible();
});

test('Android Qibla guides calibration and pauses unreliable directions', async ({
  page,
}) => {
  await sadaSession(page, { '/user': null });
  await mockAndroidPrayers(page, 'qibla');
  await page.goto('/login');
  const compass = page.getByRole('dialog', { name: 'Qibla compass' });
  await compass
    .getByRole('button', { name: 'Use saved prayer location' })
    .click();
  await expect(compass.getByText('Turn right 19°')).toBeVisible();

  const calibrate = compass.getByRole('button', { name: 'Calibrate compass' });
  await calibrate.click();
  await expect(calibrate).toHaveAttribute('aria-expanded', 'true');
  await expect(
    compass.getByText(/Move your phone slowly in a figure eight/)
  ).toBeVisible();
  await expect(
    compass.getByRole('link', { name: 'Open Google Qibla Finder' })
  ).toBeVisible();

  for (const [reading, hint] of [
    [{ calibrate: true }, /Low compass accuracy/],
    [{ interference: true }, /Compass readings suggest magnetic interference/],
    [{ level: true }, /Hold your phone flat with the screen facing up/],
  ] as const) {
    await page.evaluate((detail) => {
      window.dispatchEvent(new CustomEvent('fixture-heading', { detail }));
    }, reading);
    await expect(
      compass.getByRole('status').filter({ hasText: hint })
    ).toBeVisible();
    await expect(compass.locator('.dashboard-compass-needle')).toBeHidden();
    await expect(compass.getByText('North-up bearing')).toBeVisible();
  }

  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('fixture-heading', {
        detail: { degrees: 119, accuracy: 12 },
      })
    );
  });
  await expect(compass.getByText('Near Qibla', { exact: true })).toBeVisible();
  await expect(compass.getByText('North-up bearing')).toBeHidden();
  await expect(compass.getByRole('status')).toHaveCount(0);
  await expect(
    compass.getByText('Estimated heading accuracy ±12°')
  ).toBeVisible();
  await expect(compass.getByText('Facing Qibla', { exact: true })).toBeHidden();
  await calibrate.click();
  await expect(calibrate).toHaveAttribute('aria-expanded', 'false');
  await expect(
    compass.getByText(/Move your phone slowly in a figure eight/)
  ).toBeHidden();
});

import { expect, test } from '@playwright/test';
import { dashboardBooks } from '../visual/fixtures/dashboard-books';
import { sadaSession } from '../visual/fixtures/sada-session';
import { sampleThroughPaint, summarizeTimings } from './browser-timings';

test('Dashboard bookshelf previews through paint under CPU throttling', async ({
  page,
  context,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await sadaSession(page, dashboardBooks, 'http://127.0.0.1:4179');
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto('/dashboard');

  const shelf = page.getByRole('group', { name: 'Favourite books shelf' });
  const books = shelf.getByRole('button');
  await expect(books).toHaveCount(6);
  await shelf.scrollIntoViewIfNeeded();
  await expect(shelf.locator('img').first()).toHaveAttribute('src', /\.webp$/u);

  const timings: Record<string, number[]> = {};
  const sample = sampleThroughPaint(page, timings);
  for (const index of [1, 2, 1, 0, 1, 2]) {
    const book = books.nth(index);
    await sample(
      'preview',
      () => book.focus(),
      () => expect(book).toHaveAttribute('data-featured', 'true')
    );
    await expect
      .poll(() =>
        book
          .locator('.favourite-bookshelf-volume')
          .evaluate((volume) => volume.getAnimations().length)
      )
      .toBe(0);
  }
  await info.attach('Dashboard bookshelf timings', {
    body: JSON.stringify(summarizeTimings(timings), null, 2),
    contentType: 'application/json',
  });
});

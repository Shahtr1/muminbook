import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { mockNunitoSans } from './fixtures/mock-nunito-sans';

const path = '/suhuf/hadith-visual';
const source = 'sunan-abi-dawud';
const book = {
  uuid: source,
  label: 'Sunan Abi Dawud',
  order: 1,
  readingStatus: 'ready',
};
const { divisionTotals } = JSON.parse(
  readFileSync(new URL('./fixtures/quran-reader.json', import.meta.url), 'utf8')
);
const ar = {
  title: 'عنوان الحديث',
  text: 'نص الحديث للاختبار',
  grade: 'صحيح',
  attribution: '',
  explanation: '',
  lessons: [],
};
const en = {
  title: 'Example hadith',
  text: 'English text for the reader fixture.',
  grade: 'Authentic hadith',
  attribution: '',
  explanation: '',
  lessons: [],
};
const record = {
  id: 65065,
  ar,
  en,
  englishStatus: 'available',
  grade: 'sahih',
  topics: [85],
  collections: [{ source }],
  editions: { ar: 'hadeethenc:ar:1:fixture', en: 'hadeethenc:en:1:fixture' },
};
const pending = {
  ...record,
  id: 65066,
  ar: { ...ar, title: 'عنوان آخر', grade: 'ضعيف' },
  en: undefined,
  englishStatus: 'pending',
  grade: 'daif',
  editions: { ar: 'hadeethenc:ar:2:fixture' },
};

for (const theme of ['light', 'dark']) {
  test(`Hadith reader rail and editions in ${theme}`, async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    await mockNunitoSans(page);
    await page.addInitScript(
      (mode) => localStorage.setItem('chakra-ui-color-mode', mode),
      theme
    );
    const workspace = {
      _id: 'hadith-visual',
      title: 'Hadith reader',
      config: {
        panels: [
          { direction: 'left', active: true, fileType: 'reading', source },
        ],
      },
    };
    const fixtures: Record<string, unknown> = {
      '/auth/csrf': { csrfToken: 'hadith-visual-token' },
      '/user': { _id: 'reader', email: 'reader@example.test', roles: ['user'] },
      '/windows': [],
      '/books': [book],
      '/books/surahs': [],
      '/books/juz': [],
      '/books/quran-structure': divisionTotals,
      '/books/quran-recitations': [],
      '/suhuf/quran-reading-preferences': {},
      '/suhuf/annotations': { items: [], nextCursor: null },
      '/books/hadith/topics': [
        { id: 85, ar: 'الأخلاق', en: 'Character', parentId: null },
      ],
      [path]: workspace,
      [`${path}/config`]: workspace,
      [`/books/hadith/${source}/${pending.id}`]: pending,
    };
    await page.route('http://localhost:4005/**', async (route) => {
      const { pathname, searchParams } = new URL(route.request().url());
      if (pathname === `/books/hadith/${source}`) {
        const grade = searchParams.get('grade');
        return route.fulfill({
          json: {
            items: grade === 'sahih' ? [record] : [record, pending],
            next: null,
          },
        });
      }
      return Object.hasOwn(fixtures, pathname)
        ? route.fulfill({ json: fixtures[pathname] })
        : route.fallback();
    });

    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const reader = page.getByRole('region', { name: 'Book text' });
    const passage = reader.locator('[data-reading-text]');
    await expect(passage).toHaveText(en.text, { timeout: 25_000 });
    await expect(passage).toHaveAttribute('lang', 'en');
    await expect(passage).toHaveCSS('font-size', '16px');
    await page.getByRole('button', { name: 'العربية' }).click();
    await expect(passage).toHaveText(ar.text);
    await expect(passage).toHaveAttribute('dir', 'rtl');
    await page.getByRole('button', { name: 'English', exact: true }).click();

    const rail = page.getByRole('button', { name: 'Hadiths', exact: true });
    await rail.click();
    const sidebar = page.getByRole('region', { name: 'Hadith sidebar' });
    await expect(sidebar.getByRole('combobox', { name: 'Grade' })).toHaveValue(
      'sahih'
    );
    await expect(
      sidebar.getByRole('option', { name: 'Character · الأخلاق' })
    ).toBeAttached();
    for (const section of ['Comments', 'Highlights', 'Bookmarks']) {
      const upper = await rail.boundingBox();
      const lower = await page
        .getByRole('button', { name: section, exact: true })
        .boundingBox();
      expect(lower?.x).toBe(upper?.x);
      expect(lower?.y).toBeGreaterThan(upper?.y ?? 0);
    }
    await info.attach('Hadith sidebar', {
      body: await sidebar.screenshot(),
      contentType: 'image/png',
    });

    await sidebar.getByRole('combobox', { name: 'Grade' }).selectOption('');
    await sidebar.getByRole('button', { name: pending.ar.title }).click();
    await expect(reader.getByRole('status')).toHaveText(
      'English is pending for this Arabic revision.'
    );
    await expect(passage).toHaveAttribute('lang', 'ar');
    await expect(reader.getByText('Da‘if · ضعيف')).toBeVisible();
  });
}

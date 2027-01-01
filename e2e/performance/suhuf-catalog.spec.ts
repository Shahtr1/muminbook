import { expect as baseExpect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { isHadithCollection } from '@muminbook/core';
import { sampleThroughPaint, summarizeTimings } from './browser-timings';
import {
  catalog,
  hadithCollectionSize,
  hadithLatencyMs,
  hadithPageSize,
  hadithTitle,
  mockCatalog,
  searchNumber,
  searchTitle,
} from './suhuf-catalog-fixture';
import { studyWorkspace } from './suhuf-study-fixture';

const profiles = [
  { name: 'desktop', width: 1440, height: 900, cpuRate: 1, touch: false },
  { name: 'mobile', width: 390, height: 844, cpuRate: 4, touch: true },
] as const;
const expect = baseExpect.configure({ timeout: 20_000 });

for (const profile of profiles) {
  test.describe(profile.name, () => {
    test.use({
      viewport: { width: profile.width, height: profile.height },
      isMobile: profile.touch,
      hasTouch: profile.touch,
    });

    test('Suhuf Library and hadith browsing', async ({
      page,
      baseURL,
      browser,
    }, info) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', {
        rate: profile.cpuRate,
      });
      const fixture = await mockCatalog(page, new URL(baseURL!).origin);
      const pane = page.getByRole('region', { name: 'Left pane', exact: true });
      const book = pane.getByRole('region', { name: 'Book text' });
      const library = page.getByRole('region', { name: 'Library sidebar' });
      const libraryButton = page
        .getByRole('navigation', { name: 'Suhuf sidebar' })
        .getByRole('button', { name: 'Library', exact: true });
      const searchButton = library.getByRole('button', {
        name: 'Search Library',
        exact: true,
      });
      const librarySearch = library.getByRole('textbox', {
        name: 'Search Library',
      });
      const bookButton = (label: string) =>
        library.getByRole('button', { name: label, exact: true });
      const timings: Record<string, number[]> = {};
      let completed = false;

      const sample = sampleThroughPaint(page, timings);

      async function showLibrary() {
        if (!(await library.isVisible())) await libraryButton.click();
        await expect(searchButton).toBeVisible();
      }

      try {
        await page.goto(`/suhuf/${studyWorkspace}`, {
          waitUntil: 'domcontentloaded',
        });
        await expect(
          book.locator('[data-reading-text]').first()
        ).toBeInViewport();
        // The initial translation is already open. Visit it from the catalog after opening the Arabic text.
        const [arabic] = catalog;
        await sample('libraryOpen', showLibrary, () =>
          expect(bookButton(arabic.label)).toBeInViewport()
        );
        for (const { uuid, label } of catalog) {
          await showLibrary();
          await searchButton.click();
          await sample(
            'librarySearch',
            () => librarySearch.fill(label),
            async () => {
              await expect(bookButton(label)).toBeInViewport();
              const other = catalog.find(
                (candidate) => candidate.uuid !== uuid
              )!;
              await expect(bookButton(other.label)).toHaveCount(0);
            }
          );
          await sample(
            `bookOpen.${uuid}`,
            () => bookButton(label).click(),
            async () => {
              await expect(
                pane.getByRole('tab', {
                  name: label,
                  exact: true,
                  includeHidden: true,
                })
              ).toHaveAttribute('aria-selected', 'true');
              if (isHadithCollection(uuid)) {
                await expect(
                  book.getByRole('heading', {
                    name: hadithTitle(uuid, 1),
                    exact: true,
                  })
                ).toBeInViewport();
              } else {
                await expect(
                  book
                    .locator(
                      '[data-reading-passage-uuid="1"] [data-reading-text]'
                    )
                    .first()
                ).toBeInViewport();
              }
            }
          );
        }

        await showLibrary();
        await searchButton.click();
        await librarySearch.fill('no matching benchmark book');
        await expect(library.getByText('No matching results')).toBeVisible();
        await sample(
          'librarySearchDismiss',
          () => librarySearch.press('Escape'),
          async () => {
            await expect(searchButton).toBeFocused();
            await expect(bookButton(arabic.label)).toBeVisible();
          }
        );
        await libraryButton.click();
        await expect(library).toBeHidden();

        const hadiths = pane.getByRole('button', {
          name: 'Hadiths',
          exact: true,
        });
        const sidebar = page.getByRole('region', { name: 'Hadith sidebar' });
        const results = sidebar.getByLabel('Hadith results');
        const row = (number: number) =>
          results.getByRole('button', { name: new RegExp(`^#${number}\\b`) });
        await sample(
          'hadithListOpen',
          () => hadiths.click(),
          () => expect(row(1)).toBeInViewport()
        );
        expect(await results.getByRole('listitem').count()).toBeLessThan(
          hadithPageSize
        );
        await sample(
          'hadithListPage',
          () =>
            results.evaluate((list) => {
              list.scrollTop = list.scrollHeight;
            }),
          async () => {
            await expect(row(hadithPageSize + 1)).toBeAttached();
            expect(fixture.requests.hadithPages).toBeGreaterThan(0);
          }
        );

        const search = sidebar.getByPlaceholder('Search hadiths');
        await sample(
          'hadithSearch',
          async () => {
            await search.fill(searchTitle);
            await search.press('Enter');
          },
          async () => {
            await expect(row(searchNumber)).toBeInViewport();
            await expect(row(1)).toHaveCount(0);
          }
        );
        await sample(
          'hadithResultOpen',
          () => row(searchNumber).click(),
          () =>
            expect(
              book.getByRole('heading', { name: searchTitle, exact: true })
            ).toBeInViewport()
        );
        if (await sidebar.isVisible()) await hadiths.click();
        await sample(
          'hadithLanguageSwitch',
          () => book.getByRole('button', { name: 'Read in Arabic' }).click(),
          async () => {
            await expect(book.locator('article')).toHaveAttribute('lang', 'ar');
            await expect(
              book.getByRole('heading', {
                name: `مدخل اختباري ${searchNumber}`,
                exact: true,
              })
            ).toBeInViewport();
          }
        );
        completed = true;
      } finally {
        await writeFile(
          info.outputPath('report.json'),
          JSON.stringify(
            {
              version: 1,
              workflow: 'suhuf-catalog',
              revision: execFileSync('git', ['rev-parse', 'HEAD'], {
                encoding: 'utf8',
              }).trim(),
              profile,
              browser: browser.version(),
              completed,
              fixture: {
                books: catalog.length,
                hadithCollectionSize,
                hadithPageSize,
                hadithLatencyMs,
              },
              requests: {
                ...fixture.requests,
                quranBookPages: fixture.bookPages(),
              },
              timings: summarizeTimings(timings),
            },
            null,
            2
          )
        );
      }
    });
  });
}

import { expect as baseExpect, test, type Locator } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { documentCitations } from '@muminbook/core';
import {
  mockStudy,
  studyBookSize,
  studyDelayMs,
  studyWorkspace,
} from './suhuf-study-fixture';
import {
  studyAnnotations,
  studyLines,
  studyMatches,
  studyFileFolders,
  studyHistoryEntries,
} from './suhuf-study-data';

const profiles = [
  { name: 'desktop', width: 1440, height: 900, cpuRate: 1 },
  { name: 'mobile', width: 390, height: 844, cpuRate: 4 },
] as const;
const expect = baseExpect.configure({ timeout: 20_000 });

for (const profile of profiles) {
  test(`Suhuf study workload · ${profile.name}`, async ({
    page,
    baseURL,
    browser,
  }, info) => {
    test.setTimeout(480_000);
    page.setDefaultTimeout(30_000);
    await page.setViewportSize({
      width: profile.width,
      height: profile.height,
    });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpuRate });
    const fixture = await mockStudy(page, new URL(baseURL!).origin);
    const timings: Record<string, number[]> = {};
    const left = page.getByRole('region', { name: 'Left pane' });
    const right = page.getByRole('region', { name: 'Right pane' });
    const book = left.getByRole('region', { name: 'Book text' });
    const editor = right.getByRole('textbox', { name: 'Document text' });
    const bottom = page.locator('[data-connection-reading-content]');
    const bottomHeader = page.getByTestId('suhuf-bottom-panel-header');
    const passage = (reader: Locator, uuid: number) =>
      reader
        .locator(`[data-reading-passage-uuid="${uuid}"] [data-reading-text]`)
        .first();
    let completed = false;
    const selectWords = (words: Locator) =>
      words.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const selection = window.getSelection()!;
        selection.removeAllRanges();
        selection.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
      });

    // Measure action through its observable outcome and the following browser paint.
    // The fixed runner and assertion cadence are included consistently in each sample.
    async function sample(
      operation: string,
      action: () => Promise<unknown>,
      check: () => Promise<unknown>
    ) {
      const start = await page.evaluate(() => performance.now());
      await action();
      await check();
      const end = await page.evaluate(
        () =>
          new Promise<number>((resolve) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => resolve(performance.now()))
            )
          )
      );
      (timings[operation] ??= []).push(Math.round(end - start));
    }

    async function jump(ayah: number) {
      await left.getByRole('button', { name: /Jump from Surah/ }).click();
      const popup = page.getByRole('dialog', { name: 'Go to ayah' });
      await popup.getByRole('textbox', { name: 'Surah' }).fill('2');
      await popup.getByRole('textbox', { name: 'Ayah' }).fill(String(ayah));
      await sample(
        'bookJump',
        () => popup.getByRole('button', { name: 'Go to ayah' }).click(),
        async () => {
          await expect(passage(book, ayah + 7)).toBeInViewport();
          await expect(
            left.getByRole('button', {
              name: `Jump from Surah 2, Ayah ${ayah}`,
            })
          ).toBeVisible();
        }
      );
      // Reading virtualization must not accumulate the entire book in the DOM.
      expect(await book.locator('[data-reading-line]').count()).toBeLessThan(
        600
      );
    }

    try {
      // Navigation happens before the browser clock is available on the destination.
      const start = Date.now();
      await page.goto(`/suhuf/${studyWorkspace}`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(editor).toBeVisible();
      await expect(book.locator('[data-reading-text]').first()).toBeVisible();
      expect(await editor.locator('p').count()).toBe(studyLines);
      timings.workspaceOpen = [Date.now() - start];

      const resize = page.getByRole('separator', {
        name: 'Resize workspace split',
      });
      const ratio = Number(await resize.getAttribute('aria-valuenow'));
      await sample(
        'paneResize',
        () => resize.press(profile.name === 'mobile' ? 'ArrowUp' : 'ArrowLeft'),
        async () => {
          await expect(resize).toHaveAttribute(
            'aria-valuenow',
            String(ratio - 5)
          );
          await expect(editor).toBeVisible();
          await expect(
            book.locator('[data-reading-text]').first()
          ).toBeVisible();
        }
      );
      await resize.press(
        profile.name === 'mobile' ? 'ArrowDown' : 'ArrowRight'
      );
      await expect(resize).toHaveAttribute('aria-valuenow', String(ratio));

      const files = page.getByRole('region', { name: 'My Files sidebar' });
      await sample(
        'fileTreeOpen',
        () =>
          page
            .getByRole('navigation', { name: 'Suhuf sidebar' })
            .getByRole('button', { name: 'My Files' })
            .click(),
        async () => {
          await expect(files).toBeVisible();
          await expect(
            files.getByText('Study folder 0', { exact: true })
          ).toBeVisible();
        }
      );
      await files.getByRole('button', { name: 'Search My Files' }).click();
      await sample(
        'fileTreeSearch',
        () =>
          files
            .getByRole('textbox', { name: 'Search My Files' })
            .fill(`Study folder ${studyFileFolders - 1}`),
        () =>
          expect(
            files.getByRole('button', {
              name: new RegExp(`Study folder ${studyFileFolders - 1}`),
            })
          ).toBeVisible()
      );
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();
      await expect(files).not.toBeVisible();

      for (const ayah of [143, 200, 270]) await jump(ayah);
      const pagesBefore = fixture.bookPages();
      await sample(
        'bookPage',
        async () => {
          const [response] = await Promise.all([
            page.waitForResponse(
              (response) => {
                const url = new URL(response.url());
                return (
                  url.pathname === '/books/sahih' &&
                  url.searchParams.has('afterUuid') &&
                  response.ok()
                );
              },
              { timeout: 20_000 }
            ),
            book.evaluate((element) => {
              element.scrollTop = element.scrollHeight;
            }),
          ]);
          const { data } = await response.json();
          expect(data.length).toBeGreaterThan(0);
        },
        async () => {
          await expect.poll(fixture.bookPages).toBeGreaterThan(pagesBefore);
          await expect(
            book.locator('[data-reading-line]').last()
          ).toBeAttached();
        }
      );

      await editor.press('Control+f');
      const find = right.getByRole('textbox', { name: 'Find text' });
      for (const query of [
        'Study entry',
        'private reflection',
        'later review',
      ]) {
        await sample(
          'documentSearch',
          () => find.fill(query),
          async () => {
            await expect(
              right.getByText(`1 of ${studyLines}`, { exact: true })
            ).toBeVisible();
            await expect(
              editor.locator('.suhuf-find-current, .suhuf-find-match')
            ).toHaveCount(studyLines);
          }
        );
        await find.clear();
        await expect(
          editor.locator('.suhuf-find-current, .suhuf-find-match')
        ).toHaveCount(0);
      }
      await right.getByRole('button', { name: 'Close search' }).click();
      await editor.press('Control+End');
      const revision = fixture.document().revision;
      await sample(
        'documentSave',
        () => editor.press('End').then(() => editor.press('!')),
        async () => {
          await expect
            .poll(() => fixture.document().revision)
            .toBe(revision + 1);
          expect(
            fixture.document().content.content?.at(-1)?.content?.at(-1)?.text
          ).toContain('!');
          await expect(right.getByText('Saved', { exact: true })).toBeVisible();
        }
      );
      await editor.press('Control+Home');

      const first = editor.getByRole('button', {
        name: 'Study translation · 30',
        exact: true,
      });
      const second = editor.getByRole('button', {
        name: 'Study translation · 150',
        exact: true,
      });
      await sample(
        'citationFollow',
        () => first.first().click(),
        () => expect(passage(bottom, 30)).toBeInViewport()
      );
      await sample(
        'citationFollow',
        () => second.click(),
        () => expect(passage(bottom, 150)).toBeInViewport()
      );
      const history = page.getByRole('complementary', {
        name: 'Connections history',
      });
      await sample(
        'historyOpen',
        () =>
          page.getByRole('button', { name: 'Toggle history sidebar' }).click(),
        async () => {
          await expect(history).toBeVisible();
          await expect
            .poll(() => fixture.config.connectionHistory?.entries.length)
            .toBe(studyHistoryEntries);
        }
      );
      await sample(
        'historyReplay',
        () =>
          history.getByRole('button', { name: 'Back in Connections' }).click(),
        () => expect(passage(bottom, 30)).toBeInViewport()
      );
      await sample(
        'historyReplay',
        () =>
          history
            .getByRole('button', { name: 'Forward in Connections' })
            .click(),
        () => expect(passage(bottom, 150)).toBeInViewport()
      );
      await history.getByRole('button', { name: 'Close history' }).click();
      await page.getByRole('button', { name: 'Toggle bottom panel' }).click();
      await expect(bottom).not.toBeVisible();

      await jump(23);
      const connections = page.getByRole('dialog', {
        name: 'Passage connections',
      });
      await selectWords(passage(book, 30));
      await connections
        .getByRole('checkbox', { name: /Arabic Quran/ })
        .press('Space');
      await connections
        .getByRole('checkbox', { name: /Study commentary/ })
        .press('Space');
      await sample(
        'bookComparison',
        () =>
          connections.getByRole('button', { name: 'Open connections' }).click(),
        () => expect(passage(bottom, 30)).toBeInViewport()
      );
      for (const name of ['Study commentary', 'Arabic Quran']) {
        const tab = bottomHeader.getByRole('tab', { name, exact: true });
        await sample(
          'connectionSourceSwitch',
          async () => {
            if (await tab.isVisible()) await tab.click();
            else {
              await bottomHeader
                .getByRole('button', { name: 'More bottom panel tabs' })
                .click();
              await page
                .getByRole('dialog', { name: 'More bottom panel tabs' })
                .getByRole('button', { name, exact: true })
                .click();
            }
          },
          async () => {
            await expect(tab).toHaveAttribute('aria-selected', 'true');
            await expect(passage(bottom, 30)).toBeInViewport();
          }
        );
      }
      await page.getByRole('button', { name: 'Toggle bottom panel' }).click();
      await sample(
        'connectionsLookup',
        () => selectWords(passage(book, 30)),
        async () => {
          await connections.getByRole('tab', { name: 'Files' }).click();
          await expect(
            connections.getByRole('button', { name: /Benchmark notes/ })
          ).toContainText(`${studyMatches} matches`);
        }
      );
      await sample(
        'connectionsOpen',
        () =>
          connections.getByRole('button', { name: /Benchmark notes/ }).click(),
        () =>
          expect(
            bottomHeader.getByText(`1 of ${studyMatches}`, { exact: true })
          ).toBeVisible()
      );
      for (const match of [2, 3, 4])
        await sample(
          'connectionMatch',
          () =>
            bottomHeader
              .getByRole('button', { name: 'Next connection match' })
              .click(),
          () =>
            expect(
              bottomHeader.getByText(`${match} of ${studyMatches}`, {
                exact: true,
              })
            ).toBeVisible()
        );
      await page.getByRole('button', { name: 'Toggle bottom panel' }).click();

      await left.getByRole('button', { name: 'Comments' }).click();
      const sidebar = left.getByRole('region', { name: 'Book sidebar' });
      const search = sidebar.getByRole('textbox', { name: 'Search comments' });
      await sample(
        'annotationSearch',
        () => search.fill('Benchmark comment 003'),
        async () => {
          await expect(
            sidebar.getByRole('button', { name: /Benchmark comment 003/ })
          ).toBeVisible();
          expect(fixture.annotationPages()).toBeGreaterThanOrEqual(3);
        }
      );
      await sidebar.getByRole('button', { name: /Edit comment:/ }).click();
      const edit = page.getByRole('dialog', { name: 'Edit comment' });
      await edit
        .getByRole('textbox', { name: 'Private comment' })
        .fill('Benchmark comment 003 revised');
      await sample(
        'annotationEdit',
        () => edit.getByRole('button', { name: 'Save comment' }).click(),
        async () => {
          await expect(edit).not.toBeVisible();
          await expect(
            sidebar.getByText('revised', { exact: false })
          ).toBeVisible();
          expect(
            fixture.annotations().find(({ uuid }) => uuid === 3)?.comment
          ).toBe('Benchmark comment 003 revised');
        }
      );
      await sample(
        'annotationJump',
        () =>
          sidebar
            .getByRole('button', { name: /Benchmark comment 003 revised/ })
            .click(),
        () => expect(passage(book, 3)).toBeInViewport()
      );
      await left.getByRole('button', { name: 'Comments' }).click();
      await jump(270);

      await left.getByRole('button', { name: 'Add a comment' }).click();
      const words = passage(book, 277);
      await sample(
        'commentCompose',
        () => selectWords(words),
        () =>
          expect(
            page.getByRole('dialog', { name: 'Comment on passage' })
          ).toBeVisible()
      );
      const comment = page.getByRole('dialog', { name: 'Comment on passage' });
      await comment
        .getByRole('textbox', { name: 'Private comment' })
        .fill('New benchmark comment');
      const releaseComment = fixture.holdAnnotationSave();
      const commentMarker = left.getByRole('button', {
        name: /Delete comment on Study translation · (2:270|277)$/,
      });
      try {
        await sample(
          'commentFeedback',
          () => comment.getByRole('button', { name: 'Save comment' }).click(),
          async () => {
            await expect(commentMarker).toBeVisible();
            await expect(commentMarker).toBeDisabled();
            expect(fixture.annotations()).toHaveLength(studyAnnotations);
          }
        );
      } catch (error) {
        releaseComment();
        throw error;
      }
      await sample(
        'annotationSave',
        async () => releaseComment(),
        async () => {
          await expect
            .poll(() => fixture.annotations().length)
            .toBe(studyAnnotations + 1);
          await expect(commentMarker).toBeEnabled();
        }
      );
      await left.getByRole('button', { name: 'Highlight text' }).click();
      const releaseHighlight = fixture.holdAnnotationSave();
      const highlight = left.getByRole('button', {
        name: /Delete highlight on/,
      });
      try {
        await sample(
          'highlightFeedback',
          () => selectWords(words),
          async () => {
            await expect(highlight).toBeVisible();
            await expect(highlight).toBeDisabled();
            expect(fixture.annotations()).toHaveLength(studyAnnotations + 1);
          }
        );
      } catch (error) {
        releaseHighlight();
        throw error;
      }
      await sample(
        'highlightSave',
        async () => releaseHighlight(),
        async () => {
          await expect
            .poll(() => fixture.annotations().length)
            .toBe(studyAnnotations + 2);
          await expect(highlight).toBeEnabled();
        }
      );
      await sample(
        'highlightDelete',
        () => left.getByRole('button', { name: /Delete highlight on/ }).click(),
        async () => {
          await expect
            .poll(() => fixture.annotations().length)
            .toBe(studyAnnotations + 1);
          await expect(
            left.getByRole('button', { name: /Delete highlight on/ })
          ).toHaveCount(0);
        }
      );
      await left.getByRole('button', { name: 'Select text' }).click();

      for (const [operation, button] of [
        ['citationInsert', 'Add to Document'],
        ['quotationInsert', 'Insert quotation into Document'],
      ] as const) {
        await selectWords(words);
        await connections.getByRole('button', { name: button }).click();
        const chooser = page.getByRole('dialog', { name: button });
        if (operation === 'citationInsert') {
          await sample(
            'fileSearch',
            () =>
              chooser
                .getByRole('textbox', { name: 'Search My Files' })
                .fill('Benchmark notes'),
            () =>
              expect(
                chooser.getByRole('button', { name: /Benchmark notes/ })
              ).toBeVisible()
          );
        }
        const before = documentCitations(fixture.document().content).length;
        await sample(
          operation,
          () =>
            chooser.getByRole('button', { name: /Benchmark notes/ }).click(),
          () =>
            expect
              .poll(() => documentCitations(fixture.document().content).length)
              .toBe(before + 1)
        );
      }

      await editor.press('Control+Home');
      await sample(
        'referenceRepair',
        async () => {
          await editor
            .getByRole('button', { name: 'Retired study translation' })
            .click();
          await page
            .getByRole('dialog', { name: 'Repair reference' })
            .getByRole('button', { name: 'Choose book' })
            .click();
          await left.getByRole('button', { name: 'Use this passage' }).click();
          await left
            .getByRole('button', { name: 'Add link', exact: true })
            .click();
        },
        async () => {
          await expect
            .poll(
              () =>
                documentCitations(fixture.document().content).filter(
                  ({ citation }) =>
                    'edition' in citation.address &&
                    citation.address.edition === 'retired-edition'
                ).length
            )
            .toBe(0);
          await expect(editor).toHaveAttribute('contenteditable', 'true');
        }
      );
      expect(fixture.document().content.content?.length).toBeGreaterThanOrEqual(
        studyLines
      );
      expect(
        fixture
          .document()
          .content.content?.some(({ type }) => type === 'quotation')
      ).toBe(true);
      completed = true;
    } finally {
      const summary = Object.fromEntries(
        Object.entries(timings).map(([operation, samplesMs]) => {
          const sorted = [...samplesMs].sort((a, b) => a - b);
          return [
            operation,
            {
              samplesMs,
              medianMs:
                (sorted[Math.floor((sorted.length - 1) / 2)] +
                  sorted[Math.floor(sorted.length / 2)]) /
                2,
              maxMs: sorted.at(-1),
            },
          ];
        })
      );
      await writeFile(
        info.outputPath('report.json'),
        JSON.stringify(
          {
            version: 1,
            workflow: 'suhuf-study',
            revision: execFileSync('git', ['rev-parse', 'HEAD'], {
              encoding: 'utf8',
            }).trim(),
            browser: browser.version(),
            profile,
            completed,
            fixture: {
              bookPassages: studyBookSize,
              documentLines: studyLines,
              annotations: studyAnnotations,
              groupedMatches: studyMatches,
              fileTreeFolders: studyFileFolders,
              historyEntries: studyHistoryEntries,
              simulatedWriteDelayMs: studyDelayMs,
            },
            timings: summary,
            bookRequests: fixture.bookPages(),
            annotationRequests: fixture.annotationPages(),
          },
          null,
          2
        )
      );
      await cdp.detach();
    }
  });
}

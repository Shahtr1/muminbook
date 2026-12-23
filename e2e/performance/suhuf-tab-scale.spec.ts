import { expect, test, type Locator } from '@playwright/test';
import { documentCitations } from '@muminbook/core';
import { writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { mockStudy, studyWorkspace } from './suhuf-study-fixture';
import { studyLines } from './suhuf-study-data';

for (const tabCount of [5, 15, 30]) {
  test(`Suhuf tab scaling · ${tabCount} tabs`, async ({
    page,
    baseURL,
    browser,
  }, info) => {
    page.setDefaultTimeout(20_000);
    const fixture = await mockStudy(page, new URL(baseURL!).origin, tabCount);
    const right = page.getByRole('region', { name: 'Right pane' });
    const editor = right.getByRole('textbox', { name: 'Document text' });
    const header = page.getByTestId('suhuf-bottom-panel-header');
    const files = page.getByRole('region', { name: 'My Files sidebar' });
    const timings: Record<string, number> = {};
    let completed = false;

    async function sample(
      operation: string,
      action: () => Promise<unknown>,
      outcome: () => Promise<unknown>
    ) {
      const start = await page.evaluate(() => performance.now());
      await action();
      await outcome();
      timings[operation] = Math.round(
        (await page.evaluate(
          () =>
            new Promise<number>((resolve) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve(performance.now()))
              )
            )
        )) - start
      );
    }

    async function selectTab(container: Locator, name: string, menu: string) {
      const tab = container.getByRole('tab', { name, exact: true });
      if (await tab.isVisible()) await tab.click();
      else {
        await container.getByRole('button', { name: menu }).click();
        await page
          .getByRole('dialog', { name: menu })
          .getByRole('button', { name, exact: true })
          .click();
      }
      await expect(tab).toHaveAttribute('aria-selected', 'true');
    }

    try {
      const start = Date.now();
      await page.goto(`/suhuf/${studyWorkspace}`);
      await expect(editor.locator('p')).toHaveCount(studyLines);
      await expect(header.locator('[data-workspace-tab]')).toHaveCount(
        tabCount
      );
      await expect(
        page
          .getByRole('tabpanel', { name: 'Study translation' })
          .last()
          .locator('[data-reading-passage-uuid="30"]')
          .first()
      ).toBeInViewport();
      timings.workspaceOpen = Date.now() - start;

      await sample(
        'bookTabSwitch',
        () => selectTab(header, 'Study commentary', 'More bottom panel tabs'),
        () =>
          expect(
            page
              .getByRole('tabpanel', { name: 'Study commentary' })
              .locator('[data-reading-passage-uuid="30"]')
              .first()
          ).toBeInViewport()
      );
      const target = fixture.scaleFiles[0];
      await sample(
        'connectionFileOpen',
        () => selectTab(header, target.name, 'More bottom panel tabs'),
        () =>
          expect(
            page
              .getByRole('tabpanel', { name: target.name })
              .getByRole('document')
              .locator('p')
          ).toHaveCount(studyLines)
      );
      await page.getByRole('button', { name: 'Toggle bottom panel' }).click();

      await right.getByRole('tab', { name: 'Benchmark notes' }).click();
      await page
        .getByRole('navigation', { name: 'Suhuf sidebar' })
        .getByRole('button', { name: 'My Files' })
        .click();
      await files.getByRole('button', { name: 'Search My Files' }).click();
      const search = files.getByRole('textbox', { name: 'Search My Files' });
      const unopened = fixture.scaleFiles.at(-1)!;
      await search.fill(unopened.name);
      await sample(
        'workspaceFileOpen',
        () =>
          files
            .getByRole('button', { name: new RegExp(unopened.name) })
            .click(),
        () =>
          expect(
            right
              .getByRole('tabpanel', { name: unopened.name })
              .getByRole('textbox', { name: 'Document text' })
              .locator('p')
          ).toHaveCount(studyLines)
      );
      await expect
        .poll(
          () => fixture.config.panels?.flatMap((pane) => pane.tabs ?? []).length
        )
        .toBe(tabCount);
      const beyond = fixture.scaleFiles.at(-2)!;
      if (!(await files.isVisible())) {
        await page
          .getByRole('navigation', { name: 'Suhuf sidebar' })
          .getByRole('button', { name: 'My Files' })
          .click();
      }
      if (!(await search.isVisible()))
        await files.getByRole('button', { name: 'Search My Files' }).click();
      await search.fill(beyond.name);
      await sample(
        'workspaceLimitFeedback',
        () =>
          files.getByRole('button', { name: new RegExp(beyond.name) }).click(),
        () =>
          expect(
            page.getByText(
              `You can open up to ${tabCount} files or books in a Suhuf. Close one to open another.`
            )
          ).toBeVisible()
      );
      await page.getByRole('button', { name: 'Toggle sidebar' }).click();
      await selectTab(right, 'Benchmark notes', 'More right pane tabs');

      await editor.press('Control+Home');
      for (let index = 0; index < 5; index++)
        await editor.press('Shift+ArrowRight');
      const link = right.getByRole('button', { name: 'Link', exact: true });
      if (!(await link.isVisible()))
        await right
          .getByRole('button', { name: 'More document tools' })
          .click();
      await link.click();
      await right.getByRole('tab', { name: 'Source', exact: true }).click();
      const destination = page.getByRole('region', { name: 'Left pane' });
      await sample(
        'fileLinkPickerOpen',
        () =>
          right.getByRole('button', { name: 'Document', exact: true }).click(),
        async () => {
          await expect(
            destination.getByRole('region', { name: 'Choose link destination' })
          ).toBeVisible();
          await expect(
            destination.getByRole('document').locator('p')
          ).toHaveCount(studyLines);
        }
      );
      const save = destination.getByRole('button', {
        name: 'Add link',
        exact: true,
      });
      const revision = fixture.document().revision;
      await sample(
        'fileLinkSave',
        () => save.click(),
        async () => {
          await expect
            .poll(() => fixture.document().revision)
            .toBe(revision + 1);
          expect(
            documentCitations(fixture.document().content).some(
              ({ citation }) =>
                'fileId' in citation.address &&
                citation.address.fileId === target._id
            )
          ).toBe(true);
          await expect(editor).toHaveAttribute('contenteditable', 'true');
        }
      );
      if (tabCount === 5) {
        await sample(
          'fileLinkFollow',
          () =>
            editor.getByRole('link', { name: 'Study', exact: true }).click(),
          () =>
            expect(
              page
                .getByRole('tabpanel', { name: target.name })
                .getByRole('document')
                .locator('p')
            ).toHaveCount(studyLines)
        );
      }
      completed = true;
    } finally {
      await writeFile(
        info.outputPath('report.json'),
        JSON.stringify(
          {
            version: 1,
            workflow: 'suhuf-tab-scale',
            revision: execFileSync('git', ['rev-parse', 'HEAD'], {
              encoding: 'utf8',
            }).trim(),
            browser: browser.version(),
            tabCount,
            completed,
            timings,
          },
          null,
          2
        )
      );
    }
  });
}

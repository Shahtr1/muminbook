import { expect, test } from '@playwright/test';
import { explorer } from '../actions/explorer-actions';

const MAX_NAME_LENGTH = 100;

const withIndexedPrefix = (name: string, index: number) => {
  const prefix = `(${index}) `;
  const maxBaseLength = Math.max(1, MAX_NAME_LENGTH - prefix.length);
  const base = name.slice(0, maxBaseLength).trimEnd();
  return `${prefix}${base}`;
};

test.describe('Trash Conflict & Rename Semantics', () => {
  test.setTimeout(120_000);

  test('trash folder → recreate same name → trash again → trash allows duplicates', async ({
    page,
  }) => {
    const folder = `trash-dup-${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, folder);
    await explorer.trash.move(page, explorer.locators.folder(page, folder));

    await explorer.create.folder(page, folder);
    await explorer.trash.move(page, explorer.locators.folder(page, folder));

    await explorer.navigation.goToTrash(page);
    await explorer.expect.folderVisible(page, folder);
  });

  test('restore folder when active name conflict exists → auto-rename with (1)', async ({
    page,
  }) => {
    const base = `trash-restore-${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, base);
    await explorer.trash.move(page, explorer.locators.folder(page, base));

    await explorer.create.folder(page, base);
    await explorer.expect.folderVisible(page, base);

    await explorer.navigation.goToTrash(page);
    await explorer.trash.restore(page, explorer.locators.folder(page, base));

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.folderVisible(page, base);
    await explorer.expect.folderVisible(page, `(1) ${base}`);
  });

  test('restore folder when (1) exists → auto-increment using max + 1 strategy', async ({
    page,
  }) => {
    const base = `trash-restore-max-${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, base);
    await explorer.trash.move(page, explorer.locators.folder(page, base));

    await explorer.create.folder(page, base);
    await explorer.trash.move(page, explorer.locators.folder(page, base));
    await explorer.create.folder(page, base);

    await explorer.navigation.goToTrash(page);
    await explorer.trash.restore(page, explorer.locators.folder(page, base));

    // Generate a fresh trashed original while keeping both base and "(1)" active.
    await explorer.navigation.openMyFiles(page);
    await explorer.trash.move(page, explorer.locators.folder(page, base));
    await explorer.create.folder(page, base);

    await explorer.navigation.goToTrash(page);
    await explorer.trash.restore(page, explorer.locators.folder(page, base));

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.folderVisible(page, base);
    await explorer.expect.folderVisible(page, `(1) ${base}`);
    await explorer.expect.folderVisible(page, `(2) ${base}`);
  });

  test('restore folder respects normalization before conflict detection', async ({
    page,
  }) => {
    const token = Date.now();
    const raw = `My   Restored   Folder   ${token}`;
    const normalized = `My Restored Folder ${token}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, raw);
    await explorer.trash.move(page, explorer.locators.folder(page, normalized));

    await explorer.create.folder(page, normalized);

    await explorer.navigation.goToTrash(page);
    await explorer.trash.restore(
      page,
      explorer.locators.folder(page, normalized)
    );

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.folderVisible(page, normalized);
    await explorer.expect.folderVisible(page, `(1) ${normalized}`);
  });

  test('restore folder respects case sensitivity', async ({ page }) => {
    const base = `case-${Date.now()}`;
    const lower = `${base}-folder`;
    const upper = `${base}-FOLDER`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, lower);
    await explorer.trash.move(page, explorer.locators.folder(page, lower));

    await explorer.create.folder(page, upper);

    await explorer.navigation.goToTrash(page);
    await explorer.trash.restore(page, explorer.locators.folder(page, lower));

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.folderVisible(page, lower);
    await explorer.expect.folderVisible(page, upper);
  });

  test('restore at max length boundary → base truncated to fit suffix', async ({
    page,
  }) => {
    const base = `restore-limit-${Date.now()}-`.padEnd(MAX_NAME_LENGTH, 'R');

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, base);
    await explorer.trash.move(page, explorer.locators.folder(page, base));

    await explorer.create.folder(page, base);

    await page.context().clearCookies({ name: 'accessToken' });
    await explorer.navigation.goToTrash(page);
    await explorer.trash.restore(page, explorer.locators.folder(page, base));

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.folderVisible(page, base);
    await explorer.expect.folderVisible(page, withIndexedPrefix(base, 1));
  });

  test('moves a folder to trash after the access cookie expires', async ({
    page,
  }) => {
    const folder = `trash-expired-session-${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, folder);
    await explorer.expect.folderVisible(page, folder);
    await page.context().clearCookies({ name: 'accessToken' });

    await explorer.trash.move(page, explorer.locators.folder(page, folder));
    await explorer.navigation.goToTrash(page);
    await explorer.expect.folderVisible(page, folder);
  });
});

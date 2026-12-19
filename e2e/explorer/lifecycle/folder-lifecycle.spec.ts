import { expect, test } from '@playwright/test';
import { explorer } from '../actions/explorer-actions';

test.describe('Create Folder Explorer Lifecycle', () => {
  test('Folder item -> create → trash → restore', async ({ page }) => {
    const folderName = `mb-folder-${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, folderName);
    await explorer.expect.folderVisible(page, folderName);

    await explorer.trash.move(page, explorer.locators.folder(page, folderName));
    await explorer.expect.folderNotVisible(page, folderName);

    await explorer.navigation.goToTrash(page);
    await explorer.expect.folderVisible(page, folderName);

    await explorer.trash.restore(
      page,
      explorer.locators.folder(page, folderName)
    );

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.folderVisible(page, folderName);
  });

  test('Resource item -> create → trash → delete', async ({ page }) => {
    const folderName = `mb-folder-${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, folderName);
    await explorer.expect.folderVisible(page, folderName);

    await explorer.trash.move(page, explorer.locators.folder(page, folderName));

    await explorer.navigation.goToTrash(page);

    await explorer.trash.delete(
      page,
      explorer.locators.folder(page, folderName)
    );

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.folderNotVisible(page, folderName);
  });

  test('create folder with valid alphanumeric name', async ({ page }) => {
    const folderName = `Valid123_${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, folderName);

    await explorer.expect.folderVisible(page, folderName);
  });

  test('create folder rejects name with only dash and underscore combination', async ({
    page,
  }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, '---___');

    await explorer.expect.toastVisible(
      page,
      'Name must contain at least one letter or number'
    );
  });

  test('create folder rejects name with only dashes', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, '------');

    await explorer.expect.toastVisible(
      page,
      'Name must contain at least one letter or number'
    );
  });

  test('create folder rejects special characters', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, 'folder@name');

    await explorer.expect.toastVisible(
      page,
      'Only letters, numbers, spaces, hyphen (-), and underscore (_) are allowed'
    );
  });

  test('create folder rejects empty name', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, '');

    await explorer.expect.toastVisible(page, 'Name is required');
  });

  test('create folder limits typed names to the maximum length', async ({
    page,
  }) => {
    const folderName = `${'F'.repeat(90)}${String(Date.now()).slice(-10)}`;

    await explorer.navigation.openMyFiles(page);
    await page.getByTestId('explorer-add').click();
    await page.getByTestId('add-folder-option').click();
    const input = page.getByTestId('add-input');
    await input.fill(folderName + 'Extra');
    await expect(input).toHaveAttribute('maxlength', String(folderName.length));
    await expect(input).toHaveValue(folderName);
    await page.getByTestId('confirm-create').click();

    await explorer.expect.folderVisible(page, folderName);
  });

  test('create folder rejects name with only underscores', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, '_____');

    await explorer.expect.toastVisible(
      page,
      'Name must contain at least one letter or number'
    );
  });

  test('create folder rejects name with only spaces', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, '     ');

    await explorer.expect.toastVisible(page, 'Name is required');
  });

  test('create folder normalizes multiple spaces to single space', async ({
    page,
  }) => {
    const raw = 'My   Folder   Name';
    const expected = 'My Folder Name';

    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, raw);

    await explorer.expect.folderVisible(page, expected);
  });

  test('create folder with spaces between words', async ({ page }) => {
    const folderName = `My Folder ${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, folderName);

    await explorer.expect.folderVisible(page, folderName);
  });

  test('create folder with mixed case name', async ({ page }) => {
    const folderName = `TestCase${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, folderName);

    await explorer.expect.folderVisible(page, folderName);
  });

  test('create folder trims leading and trailing spaces', async ({ page }) => {
    const expected = `Trim Folder ${Date.now()}`;
    const raw = `   ${expected}   `;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, raw);

    await explorer.expect.folderVisible(page, expected);
  });

  test('create folder with dash and underscore anywhere', async ({ page }) => {
    const folderName = `folder-name_${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.folder(page, folderName);

    await explorer.expect.folderVisible(page, folderName);
  });

  test('create folder with same name as sibling file is rejected', async ({
    page,
  }) => {
    const base = `Shared${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.file(page, base);
    await explorer.create.folder(page, base);

    await explorer.expect.fileVisible(page, base);
    await explorer.expect.folderNotVisible(page, base);
    await explorer.expect.toastVisible(
      page,
      'An item with this name already exists in this folder'
    );
  });

  test('rename folder to existing sibling folder name → conflict', async ({
    page,
  }) => {
    const base = Date.now();
    const folderA = `Folder-A-${base}`;
    const folderB = `Folder-B-${base}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, folderA);
    await explorer.create.folder(page, folderB);

    await explorer.edit.rename(
      page,
      explorer.locators.folder(page, folderA),
      folderB
    );

    await explorer.expect.toastVisible(
      page,
      'A folder with this name already exists in the destination path'
    );
    await explorer.expect.folderVisible(page, folderA);
    await explorer.expect.folderVisible(page, folderB);
  });

  test('move folder into directory containing file with same name is rejected', async ({
    page,
  }) => {
    const base = Date.now();
    const source = `Source-${base}`;
    const target = `Target-${base}`;
    const shared = `SharedMove-${base}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, source);
    await explorer.create.folder(page, target);

    await page.goto(`/library/my-files/${encodeURIComponent(source)}`);
    await explorer.create.folder(page, shared);
    await explorer.expect.folderVisible(page, shared);

    await page.goto(`/library/my-files/${encodeURIComponent(target)}`);
    await explorer.create.file(page, shared);
    await explorer.expect.fileVisible(page, shared);

    await page.goto(`/library/my-files/${encodeURIComponent(source)}`);
    await explorer.edit.move(
      page,
      explorer.locators.folder(page, shared),
      `my-files/${target}`
    );
    await explorer.expect.toastVisible(
      page,
      'A resource with the same name already exists in target folder'
    );
    await explorer.expect.folderVisible(page, shared);

    await page.goto(`/library/my-files/${encodeURIComponent(target)}`);
    await explorer.expect.fileVisible(page, shared);
    await explorer.expect.folderNotVisible(page, shared);
  });

  test('restore folder assigns a numbered name when a Document uses its name', async ({
    page,
  }) => {
    const base = `RestoreShared${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, base);

    await explorer.trash.move(page, explorer.locators.folder(page, base));

    await explorer.create.file(page, base);

    await explorer.navigation.goToTrash(page);

    await explorer.trash.restore(page, explorer.locators.folder(page, base));

    await explorer.navigation.openMyFiles(page);

    await explorer.expect.folderVisible(page, `(1) ${base}`);
    await explorer.expect.fileVisible(page, base);
  });
});

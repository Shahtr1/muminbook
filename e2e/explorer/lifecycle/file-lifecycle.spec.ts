import { expect, test } from '@playwright/test';
import { explorer } from '../actions/explorer-actions';

test.describe('Create File Explorer Lifecycle', () => {
  test(
    'File -> create → trash → restore',
    { tag: '@smoke' },
    async ({ page }) => {
      const base = `mb-file-${Date.now()}`;

      await explorer.navigation.openMyFiles(page);

      await explorer.create.file(page, base);
      await explorer.expect.fileVisible(page, base);

      await explorer.trash.move(page, explorer.locators.file(page, `${base}`));
      await explorer.expect.fileNotVisible(page, base);

      await explorer.navigation.goToTrash(page);
      await explorer.expect.fileVisible(page, base);

      await explorer.trash.restore(
        page,
        explorer.locators.file(page, `${base}`)
      );

      await explorer.navigation.openMyFiles(page);
      await explorer.expect.fileVisible(page, base);
    }
  );

  test('Resource item -> create → trash → delete', async ({ page }) => {
    const base = `mb-file-${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.file(page, base);
    await explorer.expect.fileVisible(page, base);

    await explorer.trash.move(page, explorer.locators.file(page, `${base}`));

    await explorer.navigation.goToTrash(page);

    await explorer.trash.delete(page, explorer.locators.file(page, `${base}`));

    await explorer.navigation.openMyFiles(page);
    await explorer.expect.fileNotVisible(page, base);
  });

  test('create file with valid alphanumeric name', async ({ page }) => {
    const base = `Valid123_${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, base);

    await explorer.expect.fileVisible(page, base);
  });

  test('create file rejects name with only dash and underscore combination', async ({
    page,
  }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, '---___');

    await explorer.expect.toastVisible(
      page,
      'Name must contain at least one letter or number'
    );
  });

  test('create file rejects name with only dashes', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, '------');

    await explorer.expect.toastVisible(
      page,
      'Name must contain at least one letter or number'
    );
  });

  test('create file rejects special characters', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, 'file@name');

    await explorer.expect.toastVisible(
      page,
      'Only letters, numbers, spaces, hyphen (-), and underscore (_) are allowed'
    );
  });

  test('create file rejects empty name', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, '');

    await explorer.expect.toastVisible(page, 'Name is required');
  });

  test('create file limits typed names to the maximum length', async ({
    page,
  }) => {
    const base = `${'D'.repeat(90)}${String(Date.now()).slice(-10)}`;

    await explorer.navigation.openMyFiles(page);
    await page.getByTestId('explorer-add').click();
    await page.getByTestId('add-file-option').click();
    const input = page.getByTestId('add-input');
    await input.fill(base + 'Extra');
    await expect(input).toHaveAttribute('maxlength', String(base.length));
    await expect(input).toHaveValue(base);
    await page.getByTestId('confirm-create').click();

    await explorer.expect.fileVisible(page, base);
  });

  test('create file rejects name with only underscores', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, '_____');

    await explorer.expect.toastVisible(
      page,
      'Name must contain at least one letter or number'
    );
  });

  test('create file rejects name with only spaces', async ({ page }) => {
    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, '     ');

    await explorer.expect.toastVisible(page, 'Name is required');
  });

  test('create file normalizes multiple spaces to single space', async ({
    page,
  }) => {
    const raw = 'My   File   Name';
    const expected = 'My File Name';

    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, raw);

    await explorer.expect.fileVisible(page, expected);
  });

  test('create file with spaces between words', async ({ page }) => {
    const base = `My File ${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, base);

    await explorer.expect.fileVisible(page, base);
  });

  test('create file with mixed case name', async ({ page }) => {
    const base = `TestCase${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, base);

    await explorer.expect.fileVisible(page, base);
  });

  test('create file trims leading and trailing spaces', async ({ page }) => {
    const raw = '   Trim Me   ';
    const expected = 'Trim Me';

    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, raw);

    await explorer.expect.fileVisible(page, expected);
  });

  test('create file with dash and underscore anywhere', async ({ page }) => {
    const base = `file-name_${Date.now()}`;

    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, base);

    await explorer.expect.fileVisible(page, base);
  });

  test('create file with same name as sibling folder is rejected', async ({
    page,
  }) => {
    const base = `Shared${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.folder(page, base);
    await explorer.create.file(page, base);

    await explorer.expect.folderVisible(page, base);
    await explorer.expect.fileNotVisible(page, base);
    await explorer.expect.toastVisible(
      page,
      'An item with this name already exists in this folder'
    );
  });

  test('move file into a folder containing a same-name folder is rejected', async ({
    page,
  }) => {
    const name = `SharedMove${Date.now()}`;
    const target = `Target${Date.now()}`;
    await explorer.navigation.openMyFiles(page);
    await explorer.create.file(page, name);
    await explorer.create.folder(page, target);
    await page.goto(`/library/my-files/${target}`);
    await explorer.create.folder(page, name);
    await explorer.navigation.openMyFiles(page);
    await explorer.edit.move(
      page,
      explorer.locators.file(page, name),
      `my-files/${target}`
    );
    await explorer.expect.toastVisible(
      page,
      'A resource with the same name already exists in target folder'
    );
    await explorer.expect.fileVisible(page, name);
    await page.goto(`/library/my-files/${target}`);
    await explorer.expect.folderVisible(page, name);
    await explorer.expect.fileNotVisible(page, name);
  });

  test('restore file assigns a numbered name when a folder uses its name', async ({
    page,
  }) => {
    const base = `RestoreShared${Date.now()}`;

    await explorer.navigation.openMyFiles(page);

    await explorer.create.file(page, base);

    await explorer.trash.move(page, explorer.locators.file(page, `${base}`));

    await explorer.create.folder(page, base);

    await explorer.navigation.goToTrash(page);

    await explorer.trash.restore(page, explorer.locators.file(page, `${base}`));

    await explorer.navigation.openMyFiles(page);

    await explorer.expect.fileVisible(page, `(1) ${base}`);
    await explorer.expect.folderVisible(page, base);
  });
});

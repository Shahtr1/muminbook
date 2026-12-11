import { Page, Locator, expect } from '@playwright/test';

/* -------------------------------------------------- */
/* Helpers */

/* -------------------------------------------------- */

function fileName(base: string) {
  return `${base}.txt`;
}

function waitForResourceResponse(page: Page, method: string, path: string) {
  let refreshingSession = false;
  return page.waitForResponse(async (response) => {
    if (
      response.request().method() !== method ||
      new URL(response.url()).pathname !== path
    ) {
      return false;
    }

    if (response.status() === 401 && !refreshingSession) {
      const body = await response.json().catch(() => null);
      // The browser refreshes an expired session and retries the request once.
      refreshingSession = body?.errorCode === 'InvalidAccessToken';
      return !refreshingSession;
    }

    return true;
  });
}

/* -------------------------------------------------- */
/* Navigation */
/* -------------------------------------------------- */

async function gotoWithRetry(page: Page, url: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      return;
    } catch (error: any) {
      const message = String(error?.message ?? '');
      const retryable =
        message.includes('ERR_ABORTED') ||
        message.includes('frame was detached');
      if (!retryable || attempt === 2) throw error;
      await page.waitForTimeout(250);
    }
  }
}

const navigation = {
  async openMyFiles(page: Page) {
    await gotoWithRetry(page, '/library/books');
    await page
      .getByRole('navigation', { name: 'Library views' })
      .getByRole('link', { name: 'My Files' })
      .click();
  },

  async goToTrash(page: Page) {
    await gotoWithRetry(page, '/library/trash');
  },
};

/* -------------------------------------------------- */
/* Locators */
/* -------------------------------------------------- */

const locators = {
  folder(page: Page, name: string): Locator {
    return page.locator(
      `[data-testid="folder-item"][data-resource-name="${name}"]`
    );
  },

  file(page: Page, name: string): Locator {
    return page.locator(
      `[data-testid="file-item"][data-resource-name="${name}"]`
    );
  },

  toast(page: Page, message: string): Locator {
    return page
      .getByRole('region', { name: /^Notifications,/ })
      .getByText(message, { exact: true });
  },

  searchInput(page: Page): Locator {
    return page
      .locator(
        '[data-testid="explorer-search-input"], input[placeholder="Search"]'
      )
      .last();
  },
};

/* -------------------------------------------------- */
/* Creation */
/* -------------------------------------------------- */

async function submitCreate(page: Page) {
  const confirmBtn = page.getByTestId('confirm-create');
  await expect(confirmBtn).toBeVisible();
  // Some callers navigate immediately, which would abort an unfinished create request.
  await Promise.all([
    waitForResourceResponse(page, 'POST', '/resources'),
    confirmBtn.click(),
  ]);
}

const create = {
  async folder(page: Page, name: string) {
    await page.getByTestId('explorer-add').click();
    await page.getByTestId('add-folder-option').click();
    await page.getByTestId('add-input').fill(name);

    await submitCreate(page);
  },

  async file(page: Page, baseName: string) {
    await page.getByTestId('explorer-add').click();
    await page.getByTestId('add-file-option').click();
    await page.getByTestId('add-input').fill(baseName);

    await submitCreate(page);
  },
};

/* -------------------------------------------------- */
/* Search */
/* -------------------------------------------------- */

const search = {
  async set(page: Page, query: string) {
    const input = locators.searchInput(page);
    await expect(input).toBeVisible();
    await input.fill(query);
    await page.waitForTimeout(400);
  },

  async clear(page: Page) {
    const input = locators.searchInput(page);
    await expect(input).toBeVisible();
    await input.fill('');
    await page.waitForTimeout(400);
  },
};

/* -------------------------------------------------- */
/* Menu Helpers */
/* -------------------------------------------------- */

async function clickItemAction(item: Locator, testId: string) {
  const trigger = item.getByTestId('item-toolbar-menu');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');

  const menuId = await trigger.getAttribute('aria-controls');
  const menu = item
    .page()
    .getByRole('menu')
    .and(item.page().locator(`[id="${menuId}"]`));
  await menu.getByTestId(testId).click();
}

/* -------------------------------------------------- */
/* Trash / Restore / Delete */

/* -------------------------------------------------- */

async function submitResourceAction(
  item: Locator,
  submitButton: Locator,
  method: string,
  pathSuffix = ''
) {
  const resourceId = await item.getAttribute('data-resource-id');
  const path = `/resources/${resourceId}${pathSuffix}`;
  const [response] = await Promise.all([
    waitForResourceResponse(item.page(), method, path),
    submitButton.click(),
  ]);
  expect(response.ok(), `${method} ${path} returned ${response.status()}`).toBe(
    true
  );
  await expect(submitButton).toBeHidden();
}

async function confirmResourceAction(
  page: Page,
  item: Locator,
  action: string,
  method: string,
  pathSuffix?: string
) {
  await clickItemAction(item, action);
  const confirmButton = page.getByRole('dialog').getByTestId('confirm-submit');
  await submitResourceAction(item, confirmButton, method, pathSuffix);
}

const trash = {
  async move(page: Page, item: Locator) {
    await confirmResourceAction(page, item, 'move-to-trash', 'PATCH', '/trash');
  },

  async restore(page: Page, item: Locator) {
    await confirmResourceAction(page, item, 'restore', 'PATCH', '/restore');
  },

  async delete(page: Page, item: Locator) {
    await confirmResourceAction(page, item, 'delete', 'DELETE');
  },
};

/* -------------------------------------------------- */
/* Rename / Move */
/* -------------------------------------------------- */

const edit = {
  async rename(page: Page, item: Locator, newName: string) {
    await clickItemAction(item, 'rename');

    const input = page.getByPlaceholder('New name');
    await expect(input).toBeVisible();
    await input.fill(newName);

    const renameBtn = page.getByRole('button', { name: 'Rename' });
    await expect(renameBtn).toBeVisible();
    await renameBtn.click();
    try {
      await input.waitFor({ state: 'hidden', timeout: 5000 });
    } catch {
      // Validation errors keep modal open; caller assertions handle this path.
    }
  },

  async move(page: Page, item: Locator, destinationPath: string) {
    await clickItemAction(item, 'move-to-folder');

    const dialog = page.getByRole('dialog');
    const input = dialog.getByTestId('transfer-destination-input');
    await expect(input).toBeVisible();
    await input.fill(destinationPath);

    const moveBtn = dialog.getByTestId('transfer-move-submit');
    await expect(moveBtn).toBeVisible();
    await moveBtn.click();
    await input.waitFor({ state: 'hidden', timeout: 5000 });
  },

  async copy(page: Page, item: Locator, destinationPath: string) {
    await clickItemAction(item, 'copy');
    await page.getByTestId('transfer-destination-input').fill(destinationPath);
    await submitResourceAction(
      item,
      page.getByTestId('transfer-copy-submit'),
      'POST',
      '/copy'
    );
  },
};

/* -------------------------------------------------- */
/* Expectations */
/* -------------------------------------------------- */

const expectors = {
  async folderVisible(page: Page, name: string) {
    try {
      await expect(locators.folder(page, name)).toBeVisible();
    } catch {
      await expect(
        page.getByText(new RegExp(`^\\s*${escapeRegex(name)}\\s*$`))
      ).toBeVisible();
    }
  },

  async fileVisible(page: Page, baseName: string) {
    const name = fileName(baseName);
    try {
      await expect(locators.file(page, name)).toBeVisible();
    } catch {
      await expect(
        page.getByText(new RegExp(`^\\s*${escapeRegex(name)}\\s*$`))
      ).toBeVisible();
    }
  },

  async folderNotVisible(page: Page, name: string) {
    await expect(locators.folder(page, name)).toHaveCount(0);
  },

  async fileNotVisible(page: Page, baseName: string) {
    await expect(locators.file(page, fileName(baseName))).toHaveCount(0);
  },

  async toastVisible(page: Page, message: string) {
    await expect(locators.toast(page, message)).toBeVisible();
  },
};

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const explorer = {
  navigation,
  locators,
  create,
  search,
  trash,
  edit,
  expect: expectors,
};

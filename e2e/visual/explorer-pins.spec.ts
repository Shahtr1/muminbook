import { expect, test } from '@playwright/test';

test('Explorer locks pin controls until the toggle settles', async ({ page }, {
  project,
}) => {
  const mobile = project.name === 'mobile';
  const folders = ['Study', 'Reference', 'Archive'].map((name, index) => ({
    _id: `folder-${index}`,
    name,
    path: `my-files/${name}`,
    type: 'folder',
    pinned: index < 2,
  }));
  const releaseUnpin = Promise.withResolvers<void>();
  const releaseOverview = Promise.withResolvers<void>();
  const releaseFailure = Promise.withResolvers<void>();
  let requests = 0;
  let overviewPending = false;
  let overviewRequested = false;
  await page.route('http://localhost:4005/**', async (route) => {
    const { pathname } = new URL(route.request().url());
    switch (pathname) {
      case '/auth/csrf':
        return route.fulfill({ json: { csrfToken: 'visual-test-token' } });
      case '/user':
        return route.fulfill({
          json: { _id: 'reader', name: 'Reader', roles: ['user'] },
        });
      case '/windows':
      case '/resources/trash':
        return route.fulfill({ json: [] });
      case '/resources/is-my-files-empty':
      case '/resources/is-trash-empty':
        return route.fulfill({ json: false });
      case '/resources':
        return route.fulfill({ json: folders });
      case '/resources/overview':
        if (overviewPending) {
          overviewRequested = true;
          await releaseOverview.promise;
        }
        return route.fulfill({
          json: {
            pinned: folders.filter((folder) => folder.pinned),
            quickAccess: [],
          },
        });
      case '/resources/folder-0/toggle-pin':
        requests++;
        await releaseUnpin.promise;
        folders[0].pinned = false;
        overviewPending = true;
        return route.fulfill({ json: { pinned: false } });
      case '/resources/folder-1/toggle-pin':
        requests++;
        await releaseFailure.promise;
        return route.fulfill({
          status: 500,
          json: { message: 'Pin update failed' },
        });
      default:
        return route.fallback();
    }
  });

  try {
    await page.goto('/library/my-files');
    const sidebarToggle = page.getByRole('button', { name: 'Toggle sidebar' });
    if (mobile) await sidebarToggle.click();
    const sidebar = page.getByRole('navigation', {
      name: 'Explorer navigation',
    });
    const study = sidebar.getByRole('button', { name: 'Unpin Study' });
    const reference = sidebar.getByRole('button', { name: 'Unpin Reference' });
    await study.evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
    await expect.poll(() => requests).toBe(1);
    await expect(study).toBeDisabled();
    await expect(reference).toBeDisabled();

    if (mobile) await sidebarToggle.click();
    await page.getByRole('button', { name: 'Actions for Archive' }).click();
    const pinAction = page.getByRole('menuitem', { name: 'Pin', exact: true });
    await expect(pinAction).toBeDisabled();
    await expect(
      page.getByRole('menuitem', { name: 'Rename', exact: true })
    ).toBeEnabled();
    releaseUnpin.resolve();
    await expect.poll(() => overviewRequested).toBe(true);
    await expect(pinAction).toBeDisabled();
    releaseOverview.resolve();
    await expect(pinAction).toBeEnabled();
    await page.keyboard.press('Escape');

    if (mobile) await sidebarToggle.click();
    await expect(study).toHaveCount(0);
    await expect(reference).toBeEnabled();
    await reference.click();
    await expect.poll(() => requests).toBe(2);
    await expect(reference).toBeDisabled();
    releaseFailure.resolve();
    await expect(reference).toBeEnabled();
    expect(requests).toBe(2);
  } finally {
    releaseUnpin.resolve();
    releaseOverview.resolve();
    releaseFailure.resolve();
  }
});

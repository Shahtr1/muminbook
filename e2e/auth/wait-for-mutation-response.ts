import type { Page } from '@playwright/test';

export function waitForMutationResponse(
  page: Page,
  method: string,
  path: string
) {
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

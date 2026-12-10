import { expect, type APIRequestContext } from '@playwright/test';

export async function apiMutation(
  request: APIRequestContext,
  method: 'POST' | 'PATCH' | 'DELETE',
  url: string,
  options?: { data: Record<string, unknown> }
) {
  const tokenResponse = await request.get(new URL('/auth/csrf', url).href, {
    headers: { 'X-CSRF-Token': 'fetch' },
  });
  expect(tokenResponse.ok()).toBe(true);
  const { csrfToken } = await tokenResponse.json();
  return request.fetch(url, {
    ...options,
    method,
    headers: { 'X-CSRF-Token': csrfToken },
  });
}

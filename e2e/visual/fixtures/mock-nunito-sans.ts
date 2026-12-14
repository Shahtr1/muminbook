import type { Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

export async function mockNunitoSans(page: Page) {
  // Use the same font as the app without waiting for an external CDN.
  await page.route(
    (url) =>
      url.origin === 'https://fonts.googleapis.com' &&
      url.pathname === '/css2' &&
      Boolean(url.searchParams.get('family')?.startsWith('Nunito Sans:')),
    (route) =>
      route.fulfill({
        path: fileURLToPath(new URL('./nunito-sans/font.css', import.meta.url)),
        contentType: 'text/css',
      })
  );
  await page.route(
    /^https:\/\/fonts\.googleapis\.com\/visual-fixtures\/nunito-sans\/(normal|italic)-(cyrillic(?:-ext)?|vietnamese|latin(?:-ext)?)\.woff2$/,
    (route) => {
      const filename = new URL(route.request().url()).pathname
        .split('/')
        .at(-1);
      return route.fulfill({
        path: fileURLToPath(
          new URL(`./nunito-sans/${filename}`, import.meta.url)
        ),
        contentType: 'font/woff2',
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }
  );
}

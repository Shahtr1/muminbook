import { expect, test } from '@playwright/test';

test(
  'opens a Quran translation from the Suhuf Library',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/dashboard');
    await page
      .getByRole('main')
      .getByRole('button', { name: 'Suhuf', exact: true })
      .click();
    await expect(page).toHaveURL(/\/suhuf\/[a-f0-9]{24}$/);

    const welcome = page.getByRole('region', { name: 'Suhuf welcome' });
    await welcome.getByRole('button', { name: 'Library' }).click();

    const library = page.getByRole('region', { name: 'Library sidebar' });
    await library.getByRole('button', { name: 'Saheeh International' }).click();

    const reader = page.getByRole('region', { name: 'Book text' });
    const opening = reader.locator('[data-reading-ayah="1"]');
    await expect(opening.locator('[data-reading-text]')).toContainText(
      'Translation fixture for ayah 1.'
    );
    const marker = opening.getByRole('button', {
      name: 'Read footnote 1 for ayah 1',
    });
    const footnotes = page.getByRole('region', {
      name: 'Translator footnotes',
    });
    await expect(
      footnotes.getByText('Translator footnote fixture.')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Hide footnotes' }).click();
    await expect(footnotes).toBeHidden();
    await marker.click();
    await expect(
      footnotes.getByRole('group', { name: 'Footnote 1' })
    ).toHaveAttribute('aria-current', 'true');
  }
);

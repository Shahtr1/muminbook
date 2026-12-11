import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  accountNoticeTemplate,
  emailWordmarkContentId,
  getInvitationTemplate,
  getPasswordResetTemplate,
} from '../../packages/backend/src/features/auth/emailTemplates';

const wordmark = readFileSync(
  new URL(
    '../../packages/backend/src/features/auth/icons/muminbook-wordmark.png',
    import.meta.url
  )
).toString('base64');

const examples = [
  {
    name: 'invitation',
    message: getInvitationTemplate(
      'http://localhost:5173/register?invite=preview'
    ),
    heading: 'You’re invited to Muminbook',
    action: { label: 'Create your account', path: '/register?invite=preview' },
  },
  {
    name: 'password-reset',
    message: getPasswordResetTemplate(
      'http://localhost:5173/password/reset?code=preview&exp=123'
    ),
    heading: 'Reset your password',
    action: {
      label: 'Reset password',
      path: '/password/reset?code=preview&exp=123',
    },
  },
  {
    name: 'confirmation-code',
    message: accountNoticeTemplate(
      'Your Muminbook confirmation code',
      ['Use this code to confirm your request.'],
      { code: '012345' }
    ),
    heading: 'Your Muminbook confirmation code',
    code: '012345',
  },
];

for (const { name, message, heading, action, code } of examples) {
  test(`renders the ${name} email`, async ({ page }, testInfo) => {
    await page.setContent(
      message.html.replace(
        `cid:${emailWordmarkContentId}`,
        `data:image/png;base64,${wordmark}`
      )
    );

    const logo = page.getByRole('img', { name: 'Muminbook' });
    await expect(logo).toBeVisible();
    await expect(logo).toHaveJSProperty('naturalWidth', 262);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    if (action) {
      const url = `http://localhost:5173${action.path}`;
      await expect(
        page.getByRole('link', { name: action.label })
      ).toHaveAttribute('href', url);
      expect(message.text).toContain(url);
    }
    if (code) {
      await expect(page.getByText(code, { exact: true })).toBeVisible();
      expect(message.text).toContain(code);
    }
    await expect(page.locator('body')).toHaveJSProperty(
      'scrollWidth',
      page.viewportSize()?.width
    );
    await page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
  });
}

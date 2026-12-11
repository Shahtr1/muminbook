import { describe, expect, it, vi } from 'vitest';
import resend from '../../../config/resend.js';
import { sendMail } from '../../../utils/sendMail.js';
import {
  accountNoticeTemplate,
  emailWordmarkContentId,
  getInvitationTemplate,
  getPasswordResetTemplate,
} from '../emailTemplates.js';

vi.mock('../../../config/resend.js', () => ({
  default: { emails: { send: vi.fn() } },
}));

describe('Muminbook account emails', () => {
  it('sends the inline logo referenced by the invitation HTML', async () => {
    const template = getInvitationTemplate(
      'https://muminbook.com/register?invite=example'
    );

    await sendMail({ to: 'recipient@example.test', ...template });

    expect(resend?.emails.send).toHaveBeenCalledWith(
      expect.objectContaining({
        html: expect.stringContaining(`cid:${emailWordmarkContentId}`),
        attachments: [
          {
            filename: 'muminbook-wordmark.png',
            contentId: emailWordmarkContentId,
            content: expect.any(Buffer),
          },
        ],
      })
    );
  });

  it('escapes account notice text and preserves it in the plain-text email', () => {
    const reason = 'Remove the file named <example> & contact support.';
    const template = accountNoticeTemplate('Account suspended', [reason]);

    expect(template.html).toContain('&lt;example&gt; &amp;');
    expect(template.text).toBe(reason);
  });

  it('escapes password reset link parameters only in HTML', () => {
    const url =
      'https://muminbook.com/password/reset?code=example&exp=123&source=email';
    const template = getPasswordResetTemplate(url);

    expect(template.html).toContain(
      'href="https://muminbook.com/password/reset?code=example&amp;exp=123&amp;source=email"'
    );
    expect(template.text).toContain(url);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getInvitationTemplate } from '../emailTemplates.js';

const address = 'invitee@example.test';
const url = 'http://localhost:5173/register?invite=local-example';
const invitation = { to: address, ...getInvitationTemplate(url) };

describe('local email capture', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('RESEND_API_KEY', undefined);
    vi.stubEnv('EMAIL_SENDER', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('captures the original recipient, both bodies, and the inline logo without Resend credentials', async () => {
    const fetchMail = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ ID: 'local-message' }));
    vi.stubGlobal('fetch', fetchMail);
    const { sendMail } = await import('../../../utils/sendMail.js');

    await expect(sendMail(invitation)).resolves.toMatchObject({
      data: { id: 'local-message' },
      error: null,
    });

    const [[endpoint, request]] = fetchMail.mock.calls;
    expect(endpoint).toBe('http://127.0.0.1:8025/api/v1/send');
    expect(request).toMatchObject({ method: 'POST', redirect: 'error' });
    expect(JSON.parse(String(request?.body))).toMatchObject({
      To: [{ Email: address }],
      Text: expect.stringContaining(url),
      HTML: expect.stringContaining(url),
      Attachments: [
        expect.objectContaining({
          ContentID: 'muminbook-wordmark',
          Content: expect.any(String),
        }),
      ],
    });
  });

  it('reports that Mailpit needs to be started when the inbox is unreachable', async () => {
    const fetchMail = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError('fetch failed'));
    vi.stubGlobal('fetch', fetchMail);
    const { sendMail } = await import('../../../utils/sendMail.js');

    await expect(sendMail(invitation)).resolves.toMatchObject({
      data: null,
      error: { message: expect.stringContaining('Start Mailpit') },
    });
    expect(fetchMail).toHaveBeenCalledTimes(1);
  });
});

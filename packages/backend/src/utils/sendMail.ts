import { readFileSync } from 'node:fs';
import type { CreateEmailResponse } from 'resend';
import resend from '../config/resend.js';
import { getEnv, NODE_ENV } from '../constants/env.js';
import { emailWordmarkContentId } from '../features/auth/emailTemplates.js';

const wordmark = readFileSync(
  new URL('../features/auth/icons/muminbook-wordmark.png', import.meta.url)
);
const filename = 'muminbook-wordmark.png';
const emailSender =
  NODE_ENV === 'development' ? undefined : getEnv('EMAIL_SENDER');

type Params = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

function mailpitFailure(
  message: string,
  statusCode: number | null = null
): CreateEmailResponse {
  return {
    data: null,
    error: { name: 'application_error', message, statusCode },
    headers: null,
  };
}

export async function sendMail(message: Params): Promise<CreateEmailResponse> {
  if (resend && emailSender) {
    return resend.emails.send({
      ...message,
      from: emailSender,
      attachments: [
        { filename, contentId: emailWordmarkContentId, content: wordmark },
      ],
    });
  }

  const response = await fetch('http://127.0.0.1:8025/api/v1/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify({
      From: { Name: 'Muminbook', Email: 'noreply@muminbook.test' },
      To: [{ Email: message.to }],
      Subject: message.subject,
      Text: message.text,
      HTML: message.html,
      Attachments: [
        {
          Filename: filename,
          ContentID: emailWordmarkContentId,
          Content: wordmark.toString('base64'),
        },
      ],
    }),
  }).catch(() => null);

  if (!response) {
    return mailpitFailure(
      'Local email capture is unavailable. Start Mailpit with docker compose -f compose.mailpit.yml up -d.'
    );
  }
  if (!response.ok) {
    return mailpitFailure('Mailpit rejected the email', response.status);
  }
  const result: unknown = await response.json().catch(() => null);
  if (
    !result ||
    typeof result !== 'object' ||
    !('ID' in result) ||
    typeof result.ID !== 'string' ||
    !result.ID
  ) {
    return mailpitFailure('Mailpit did not return a message ID');
  }
  return { data: { id: result.ID }, error: null, headers: null };
}

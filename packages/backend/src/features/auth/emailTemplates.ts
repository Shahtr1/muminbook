export const emailWordmarkContentId = 'muminbook-wordmark';

type EmailOptions = {
  heading?: string;
  action?: { label: string; url: string };
  code?: string;
  note?: string;
};

const palette = {
  background: '#f4f2ee',
  surface: '#ffffff',
  border: '#d6d6d6',
  text: '#343637',
  brand: '#27a69f',
  brandTint: '#e3fdfc',
  brandStrong: '#166561',
};

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => entities[character]);

export function accountNoticeTemplate(
  subject: string,
  paragraphs: string[],
  { heading = subject, action, code, note }: EmailOptions = {}
) {
  const actionButton = action
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:24px">
        <tr><td bgcolor="${palette.brandStrong}" style="border-radius:6px;mso-padding-alt:12px 20px">
          <a href="${escapeHtml(action.url)}" style="display:inline-block;padding:12px 20px;mso-padding-alt:0;color:#ffffff;font-size:16px;font-weight:bold;line-height:24px;text-decoration:none">${escapeHtml(action.label)}</a>
        </td></tr>
      </table>`
    : '';
  const verificationCode = code
    ? `<p style="margin:24px 0 0;padding:12px 16px;border-radius:6px;background:${palette.brandTint};color:${palette.brandStrong};font-family:monospace;font-size:24px;font-weight:bold;line-height:32px;letter-spacing:4px">${escapeHtml(code)}</p>`
    : '';

  return {
    subject,
    text: [
      ...paragraphs,
      action && `${action.label}: ${action.url}`,
      code,
      note,
    ]
      .filter(Boolean)
      .join('\n\n'),
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${palette.background};font-family:Arial,Helvetica,sans-serif;color:${palette.text}">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="${palette.background}">
    <tr><td align="center" style="padding:32px 16px">
      <!--[if mso]><table role="presentation" width="560" align="center"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="${palette.surface}" style="max-width:560px;border:1px solid ${palette.border};border-top:4px solid ${palette.brand};border-radius:10px;background:${palette.surface}">
        <tr><td style="padding:24px;border-bottom:1px solid ${palette.border}">
          <img src="cid:${emailWordmarkContentId}" width="157" height="37" alt="Muminbook" style="display:block;border:0;color:${palette.brandStrong};font-size:18px;font-weight:bold">
        </td></tr>
        <tr><td style="padding:24px 24px 28px">
          <h1 style="margin:0;color:${palette.text};font-size:26px;line-height:34px">${escapeHtml(heading)}</h1>
          ${paragraphs.map((paragraph) => `<p style="margin:12px 0 0;font-size:16px;line-height:25px;overflow-wrap:anywhere">${escapeHtml(paragraph)}</p>`).join('')}
          ${actionButton}
          ${verificationCode}
          ${note ? `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid ${palette.border};font-size:14px;line-height:22px">${escapeHtml(note)}</p>` : ''}
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`,
  };
}

export const getInvitationTemplate = (url: string) =>
  accountNoticeTemplate(
    'You’re invited to Muminbook',
    [
      'Use the email address that received this invitation to set up your Muminbook account.',
    ],
    {
      action: { label: 'Create your account', url },
      note: 'Your invitation expires in two days.',
    }
  );

export const passwordChangedTemplate = accountNoticeTemplate(
  'Your Muminbook password was changed',
  ['Your password was changed and your other sessions were signed out.'],
  {
    heading: 'Your password was changed',
    note: 'If you didn’t make this change, request a password reset from the Muminbook sign-in page.',
  }
);

export const getPasswordResetTemplate = (url: string) =>
  accountNoticeTemplate(
    'Reset your Muminbook password',
    [
      'We received a request to reset the password for your Muminbook account. This link expires in one hour.',
    ],
    {
      heading: 'Reset your password',
      action: { label: 'Reset password', url },
      note: 'If you didn’t request a reset, you can ignore this email.',
    }
  );

export const getVerifyEmailTemplate = (url: string) =>
  accountNoticeTemplate(
    'Verify your Muminbook email address',
    ['Confirm this email address to finish setting up your Muminbook account.'],
    {
      heading: 'Verify your email address',
      action: { label: 'Verify email address', url },
      note: 'If you didn’t sign up for Muminbook, you can ignore this email.',
    }
  );

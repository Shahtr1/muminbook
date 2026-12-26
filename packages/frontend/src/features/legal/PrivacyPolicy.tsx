import { Link as ChakraLink, Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { PolicyPage, PolicySection } from './PolicyPage';

export function PrivacyPolicy() {
  return (
    <PolicyPage title="Privacy Policy">
      <PolicySection title="Information we use">
        <Text>
          We store your profile, primary email and any verified backup email,
          account status and when it changed, session information, and the last
          successful sign-in. We use these to provide accounts, verify email
          addresses, recover access, and support users. We also store the
          content, book favourites, and links you save and the settings needed
          to reopen your workspaces.
        </Text>
        <Text>
          On Android, Suhuf’s Offline Library stores downloaded books, tabs,
          bookmarks, reading positions, and reader settings on your device. The
          same local workspace is available before and after signing in.
        </Text>
      </PolicySection>
      <PolicySection title="App usage analytics">
        <Text>
          We use account creation, email verification, and last sign-in dates to
          show aggregate account trends to administrators. When you open an app,
          we may record your account, the app name, and the UTC date once per
          app per day. These usage records expire after 30 days and help us
          understand which apps people use. The analytics dashboard shows
          aggregate counts. Usage records do not include files, workspaces,
          passages, or recitations.
        </Text>
      </PolicySection>
      <PolicySection title="Administrator access">
        <Text>
          Authorized administrators can view account details and may access
          stored content, including content you haven’t shared, for support,
          security, or enforcement. Our admin tools record privileged account
          actions with the administrator, target, time, outcome, and reason
          where relevant. The current admin panel provides account support and
          enforcement controls. Content is reviewed when needed. Muminbook does
          not automatically scan stored content.
        </Text>
      </PolicySection>
      <PolicySection title="Service providers">
        <Text>
          We use infrastructure providers to serve the website and store its
          data, and an email provider to deliver account messages. The public
          website uses Cloudflare’s performance beacon. External files and sites
          you open have their own privacy practices.
        </Text>
        <ChakraLink asChild>
          <Link to="/cookies">Cookies & Browser Storage</Link>
        </ChakraLink>
      </PolicySection>
      <PolicySection title="Downloads, deactivation, and deletion">
        <Text>
          Use Profile to download available account data. Use Settings & Privacy
          to deactivate or permanently delete your account. Deactivation keeps
          your data available for reactivation and has no automatic expiration.
        </Text>
        <Text>
          Permanent deletion blocks account access immediately and schedules
          removal of your profile, stored Explorer and Suhuf data, sessions, app
          usage records, and identifying references from admin history. Copies
          stored on external services are managed there. Backups and email
          delivery records follow their infrastructure retention schedules. To
          request a review of an account suspension, use the contact in your
          suspension email.
        </Text>
      </PolicySection>
    </PolicyPage>
  );
}

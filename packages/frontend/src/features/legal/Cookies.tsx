import { Link as ChakraLink, Stack, Text } from '@chakra-ui/react';
import { PolicyPage, PolicySection } from './PolicyPage';

const storage = [
  [
    'accessToken',
    'Authenticates requests while you’re signed in. Expires after 15 minutes.',
  ],
  [
    'refreshToken',
    'Renews your signed-in session. Expires after 30 days unless renewed.',
  ],
  [
    '__Host-csrf',
    'Helps protect requests that change data. Uses a session cookie.',
  ],
  [
    'deactivatedAccount',
    'Lets you manage a deactivated account after signing in. Expires after 15 minutes.',
  ],
  [
    'chakra-ui-color-mode',
    'Stores your website theme preference in local storage until it is cleared.',
  ],
  [
    'muminbook-appearance',
    'Stores your Android appearance preference on the device until it is reset or cleared.',
  ],
  [
    'muminbook-playback-v1',
    'Stores your recent Quran recitation, listening position, queue, and player settings for your account on this device.',
  ],
] as const;

export function Cookies() {
  return (
    <PolicyPage title="Cookies & Browser Storage">
      <PolicySection title="What Muminbook stores">
        <Stack as="dl" gap={3}>
          {storage.map(([name, purpose]) => (
            <Stack as="div" gap={1} key={name}>
              <Text as="dt" fontWeight="semibold" overflowWrap="anywhere">
                {name}
              </Text>
              <Text as="dd">{purpose}</Text>
            </Stack>
          ))}
        </Stack>
      </PolicySection>
      <PolicySection title="Website performance">
        <Text>
          The public website uses Cloudflare’s performance beacon to measure
          things such as page load times. Cloudflare describes its beacon as
          operating without cookies or browser storage.
        </Text>
        <ChakraLink href="https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/">
          Cloudflare’s performance beacon documentation
        </ChakraLink>
      </PolicySection>
      <PolicySection title="Your controls">
        <Text>
          Use your browser settings to clear or block cookies and local storage.
          Clearing cookies can sign you out. Clearing local storage resets your
          saved theme and playback settings on this device.
        </Text>
      </PolicySection>
    </PolicyPage>
  );
}

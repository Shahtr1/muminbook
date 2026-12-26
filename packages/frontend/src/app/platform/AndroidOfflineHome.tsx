import { Button, Flex, Heading, Text } from '@chakra-ui/react';
import { PrayerShortcutLink } from '@/features/prayers/PrayerShortcut';
import { AndroidSadaShortcut } from '../sada/AndroidSadaShortcut';
import { DarkModeToggle } from './DarkModeToggle';

export function AndroidOfflineHome({
  online,
  pending,
  onRetry,
}: {
  online: boolean;
  pending?: boolean;
  onRetry: () => void;
}) {
  return (
    <Flex
      as="main"
      direction="column"
      align="center"
      justify="center"
      minH="100dvh"
      px={5}
      gap={5}
    >
      <DarkModeToggle position="absolute" inset="10px 20px auto auto" />
      <Heading size="lg">
        {online ? 'Can’t connect right now' : 'You’re offline'}
      </Heading>
      <Text textAlign="center" color="fg.muted" maxW="32rem">
        Check prayer times or listen to your downloads on this phone.
      </Text>
      <Flex gap={3} align="stretch" justify="center" wrap="wrap">
        <PrayerShortcutLink layout="compact" />
        <AndroidSadaShortcut compact />
      </Flex>
      {online && (
        <Button variant="outline" loading={pending} onClick={onRetry}>
          Try again
        </Button>
      )}
    </Flex>
  );
}

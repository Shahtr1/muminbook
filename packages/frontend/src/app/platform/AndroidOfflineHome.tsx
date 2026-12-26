import { Button, Flex, Heading, Stack } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { AndroidQuickActions } from './AndroidQuickActions';
import { AndroidMuminbookWordmark } from './AndroidMuminbookWordmark';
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
  const { border, surface } = useSemanticColors();
  return (
    <Stack as="main" align="center" minH="100dvh" px={4} gap={6}>
      <Flex
        as="header"
        w="full"
        maxW="28rem"
        minH="56px"
        align="center"
        justify="space-between"
      >
        <AndroidMuminbookWordmark />
        <DarkModeToggle />
      </Flex>
      <Stack w="full" maxW="28rem" gap={3}>
        <Flex
          align="center"
          justify="space-between"
          wrap="wrap"
          gap={2}
          px={3}
          py={2}
          rounded="lg"
          bg={surface.subtle}
          borderWidth="1px"
          borderColor={border.subtle}
        >
          <Heading as="h1" size="sm">
            {online ? 'Can’t connect right now' : 'You’re offline'}
          </Heading>
          {online && (
            <Button
              size="sm"
              variant="outline"
              loading={pending}
              onClick={onRetry}
            >
              Try again
            </Button>
          )}
        </Flex>
        <AndroidQuickActions />
      </Stack>
    </Stack>
  );
}

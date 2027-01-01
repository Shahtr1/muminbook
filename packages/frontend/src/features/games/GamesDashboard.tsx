import { Box, EmptyState, Heading, Stack } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { GamesIcon } from './icons/GamesIcon';

export function GamesDashboard() {
  const { border, icon, surface, text } = useSemanticColors();

  return (
    <Box
      as="main"
      w="full"
      minW={0}
      px={{ base: 4, md: 6 }}
      py={{ base: 5, md: 7 }}
    >
      <Stack maxW="1180px" mx="auto" gap={{ base: 5, md: 7 }}>
        <Heading
          as="h1"
          fontSize={{ base: '2xl', md: '3xl' }}
          color={text.primary}
        >
          Games
        </Heading>
        <EmptyState.Root
          bg={surface.content}
          borderColor={border.subtle}
          borderWidth="1px"
          borderRadius="xl"
        >
          <EmptyState.Content>
            <EmptyState.Indicator aria-hidden="true" pointerEvents="none">
              <GamesIcon dimensions="40px" activeColor={icon.active} />
            </EmptyState.Indicator>
            <EmptyState.Title as="p" color={text.secondary}>
              No games available yet.
            </EmptyState.Title>
          </EmptyState.Content>
        </EmptyState.Root>
      </Stack>
    </Box>
  );
}

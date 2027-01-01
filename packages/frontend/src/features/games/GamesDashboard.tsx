import { Box, EmptyState, Heading, Stack } from '@chakra-ui/react';
import { defaultAppsDashboard } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState } from 'react';
import { FeatureCatalogToolbar } from '@/app/FeatureCatalogToolbar';
import { GameAgeFilters, type GameAge } from './components/GameAgeFilters';
import { GamesIcon } from './icons/GamesIcon';

export function GamesDashboard() {
  const { border, icon, surface, text } = useSemanticColors();
  const [query, setQuery] = useState('');
  const [config, setConfig] = useState(defaultAppsDashboard);
  const [age, setAge] = useState<GameAge>();
  const ageContext = age ? ` for ${age.toLowerCase()}` : '';
  const emptyMessage = query.trim()
    ? `No games match your search${ageContext}.`
    : `No games available${ageContext} yet.`;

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
        <FeatureCatalogToolbar
          catalog="Games"
          query={query}
          onQueryChange={setQuery}
          config={config}
          centerContent={<GameAgeFilters selected={age} onChange={setAge} />}
          onConfigChange={(patch) =>
            setConfig((current) => ({ ...current, ...patch }))
          }
        />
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
            <EmptyState.Title as="p" color={text.secondary} role="status">
              {emptyMessage}
            </EmptyState.Title>
          </EmptyState.Content>
        </EmptyState.Root>
      </Stack>
    </Box>
  );
}

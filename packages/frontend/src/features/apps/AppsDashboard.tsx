import { Box, Button, Flex, Grid, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { FeatureCatalogToolbar } from '@/app/FeatureCatalogToolbar';
import { useOpenSuhuf } from '@/app/window-apps/suhuf/hooks/useOpenSuhuf';
import { useOpenSada } from '@/app/window-apps/sada/hooks/useOpenSada';
import { findApps } from './appsCatalog';
import { AppTile } from './AppTile';
import { useAppsDashboardConfig } from './hooks/useAppsDashboardConfig';

export function AppsDashboard() {
  const { text } = useSemanticColors();
  const { config, save } = useAppsDashboardConfig();
  const [query, setQuery] = useState('');
  const openSuhuf = useOpenSuhuf();
  const openSada = useOpenSada();
  const open = { suhuf: openSuhuf, sada: openSada };
  const apps = findApps(query, config.sort);
  return (
    <Box w="full" minW={0} px={{ base: 4, md: 6 }} py={{ base: 5, md: 7 }}>
      <Stack maxW="1180px" mx="auto" gap={{ base: 5, md: 7 }}>
        <Stack gap={1}>
          <Text
            as="h1"
            fontSize={{ base: '2xl', md: '3xl' }}
            fontWeight="bold"
            color={text.primary}
          >
            Apps
          </Text>
          <Text color={text.secondary} fontSize="sm">
            Choose an app to read, study or listen to the Quran.
          </Text>
        </Stack>
        <FeatureCatalogToolbar
          catalog="Apps"
          query={query}
          onQueryChange={setQuery}
          config={config}
          onConfigChange={save}
        />
        {apps.length ? (
          <Grid
            as="section"
            aria-label="Available apps"
            templateColumns={
              config.view === 'compact'
                ? {
                    base: 'repeat(2, minmax(0, 1fr))',
                    md: 'repeat(auto-fit, minmax(190px, 240px))',
                  }
                : { base: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }
            }
            gap={{ base: 4, md: 6 }}
            data-apps-view={config.view}
          >
            {apps.map((app) => (
              <AppTile
                key={app.id}
                app={app}
                view={config.view}
                onOpen={open[app.id]}
              />
            ))}
          </Grid>
        ) : (
          <Flex
            minH="220px"
            align="center"
            justify="center"
            direction="column"
            gap={3}
            textAlign="center"
          >
            <Text color={text.secondary}>No apps match your search.</Text>
            <Button size="sm" variant="outline" onClick={() => setQuery('')}>
              Show all apps
            </Button>
          </Flex>
        )}
      </Stack>
    </Box>
  );
}

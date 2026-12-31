import { Tooltip } from '@muminbook/web/ui/tooltip';
import {
  Box,
  Button,
  Flex,
  Grid,
  Icon,
  NativeSelect,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useState } from 'react';
import { createNameSearch, type AppsDashboardConfig } from '@muminbook/core';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { LuGrid2X2, LuGrid3X3, LuList } from 'react-icons/lu';
import { useOpenSuhuf } from '@/app/window-apps/suhuf/hooks/useOpenSuhuf';
import { useOpenSada } from '@/app/window-apps/sada/hooks/useOpenSada';
import { appsCatalog } from './appsCatalog';
import { AppTile } from './AppTile';
import { useAppsDashboardConfig } from './hooks/useAppsDashboardConfig';

const views = [
  { value: 'large', label: 'Large tiles', icon: LuGrid2X2 },
  { value: 'compact', label: 'Compact tiles', icon: LuGrid3X3 },
  { value: 'list', label: 'List view', icon: LuList },
] as const;

export function AppsDashboard() {
  const { surface, text, border } = useSemanticColors();
  const { config, save } = useAppsDashboardConfig();
  const [query, setQuery] = useState('');
  const openSuhuf = useOpenSuhuf();
  const openSada = useOpenSada();
  const open = { suhuf: openSuhuf, sada: openSada };
  const search = createNameSearch(query);
  const apps = search.filter(appsCatalog, (app) => [
    app.name,
    app.category,
    app.description,
    ...app.features,
    ...app.searchTerms,
  ]);
  if (config.sort !== 'default')
    apps.sort((a, b) =>
      config.sort === 'name-asc'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name)
    );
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
        <Flex
          role="group"
          aria-label="Apps controls"
          position="sticky"
          top={0}
          zIndex="sticky"
          bg={surface.page}
          wrap="wrap"
          align="center"
          gap={3}
          justify="space-between"
          borderBottom="1px solid"
          borderColor={border.subtle}
          pb={4}
        >
          <Box
            flex={{ base: '1 1 100%', md: '1 1 250px' }}
            maxW={{ md: '350px' }}
          >
            <XSearch
              placeholder="Search apps"
              inputAriaLabel="Search apps"
              value={query}
              onChange={setQuery}
              height="40px"
              size="md"
            />
          </Box>
          <Flex align="center" gap={2} wrap="wrap">
            <Flex
              role="group"
              aria-label="App view"
              border="1px solid"
              borderColor={border.subtle}
              borderRadius="lg"
              p="1"
              gap="1"
              bg={surface.content}
            >
              {views.map(({ value, label, icon }) => (
                <Tooltip content={label} key={value}>
                  <Button
                    size="sm"
                    variant={config.view === value ? 'solid' : 'ghost'}
                    colorPalette="teal"
                    aria-label={label}
                    aria-pressed={config.view === value}
                    onClick={() => save({ view: value })}
                  >
                    <Icon as={icon} boxSize={4} />
                  </Button>
                </Tooltip>
              ))}
            </Flex>
            <NativeSelect.Root size="sm" w="132px">
              <NativeSelect.Field
                aria-label="Sort apps"
                value={config.sort}
                onChange={(event) =>
                  save({
                    sort: event.target.value as AppsDashboardConfig['sort'],
                  })
                }
              >
                <option value="default">Default order</option>
                <option value="name-asc">Name A–Z</option>
                <option value="name-desc">Name Z–A</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Flex>
        </Flex>
        {apps.length ? (
          <Grid
            as="section"
            aria-label="Available apps"
            templateColumns={
              config.view === 'list'
                ? '1fr'
                : config.view === 'compact'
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

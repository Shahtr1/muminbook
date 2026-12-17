import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { XSearch } from '@muminbook/web/ui/XSearch';
import {
  Box,
  chakra,
  Flex,
  Heading,
  Stack,
  Tabs,
  Text,
} from '@chakra-ui/react';
import { useDeferredValue, useState } from 'react';
import { categories, findTokens, type StudioToken } from './catalog';
import { SemanticComparison, ThemeTokens } from './Foundations';
import { useStudioColors } from './hooks/useStudioColors';
import { findIcons, type StudioIcon } from './iconCatalog';
import { IconGallery } from './IconGallery';
import { findSpecimens, type Specimen } from './specimenCatalog';
import { Specimens } from './Specimens';
import { UiStudioSVG } from '@muminbook/web/ui/icons/UiStudioSVG';
import { SidebarTab } from '@muminbook/web/ui/sidebar/SidebarTab';
import { SidebarTabBar } from '@muminbook/web/ui/sidebar/SidebarTabBar';

const searchPlaceholder = 'Search the studio';

export interface StudioContributions {
  tokens?: readonly StudioToken[];
  icons?: readonly StudioIcon[];
  specimens?: readonly Specimen[];
}

export function UiStudio({
  contributions = {},
}: {
  contributions?: StudioContributions;
}) {
  const [category, setCategory] = useState('components');
  const [search, setSearch] = useState('');
  const searchText = search.trim();
  const deferredQuery = useDeferredValue(searchText);
  const query = searchText ? deferredQuery : '';
  const { border, brand, icon, surface, text } = useSemanticColors();
  const roles = useStudioColors(query);
  const sections = categories
    .filter(({ id }) => query || id === category)
    .map((section) => {
      const { id } = section;
      const specimens = findSpecimens(id, query, contributions.specimens);
      const tokens = findTokens(id, query, contributions.tokens);
      const icons = id === 'icons' ? findIcons(query, contributions.icons) : [];
      const colors = id === 'colors' ? roles : [];
      const count =
        specimens.length + tokens.length + icons.length + colors.length;
      return { ...section, specimens, tokens, icons, colors, count };
    })
    .filter(({ count }) => count > 0);
  const resultCount = sections.reduce((total, { count }) => total + count, 0);

  const renderSection = ({
    id,
    label,
    description,
    specimens,
    tokens,
    icons,
    colors,
  }: (typeof sections)[number]) => (
    <Stack
      as="section"
      aria-labelledby={`studio-${id}`}
      key={id}
      gap={4}
      minW={0}
    >
      <Stack gap={1}>
        <Heading as="h2" id={`studio-${id}`} size="xl">
          {label}
        </Heading>
        {!query && (
          <Text color={icon.muted} fontSize="sm">
            {description}
          </Text>
        )}
      </Stack>
      {specimens.length > 0 && (
        <Specimens
          entries={specimens}
          minColumnWidth={id === 'layout' ? '30rem' : undefined}
        />
      )}
      {icons.length > 0 && <IconGallery entries={icons} />}
      {colors.length > 0 && (
        <chakra.details
          key={query ? 'matched-roles' : 'all-roles'}
          open={Boolean(query)}
          borderWidth="1px"
          borderColor={border.light}
          bg={surface.base}
          rounded="lg"
        >
          <Box
            as="summary"
            cursor="pointer"
            px={4}
            py={3}
            fontWeight="semibold"
          >
            Compare light and dark semantic roles
          </Box>
          <Box p={3} pt={0}>
            <SemanticComparison roles={colors} />
          </Box>
        </chakra.details>
      )}
      {tokens.length > 0 && (
        <ThemeTokens tokens={tokens} searching={Boolean(query)} />
      )}
    </Stack>
  );

  return (
    <Stack
      as="main"
      aria-labelledby="ui-studio-title"
      w="full"
      maxW="90rem"
      mx="auto"
      minW={0}
      gap={{ base: 5, md: 7 }}
      pb={6}
      color={text.primary}
    >
      <Stack
        position="relative"
        rounded="2xl"
        borderWidth="1px"
        borderColor={border.light}
        overflow="clip"
        bg={{ base: 'brand.50', _dark: 'brand.900' }}
        p={{ base: 5, md: 8 }}
        gap={5}
      >
        <Box
          aria-hidden="true"
          display={{ base: 'none', lg: 'grid' }}
          placeItems="center"
          position="absolute"
          insetInlineEnd={8}
          insetBlock={0}
          opacity={0.16}
          pointerEvents="none"
        >
          <UiStudioSVG dimensions="9.5rem" activeColor={brand.primary} />
        </Box>
        <Stack position="relative" gap={2}>
          <Flex align="center" gap={2}>
            <UiStudioSVG dimensions="24px" activeColor={brand.primary} />
            <Heading
              as="h1"
              id="ui-studio-title"
              size={{ base: '2xl', md: '3xl' }}
              letterSpacing="tight"
            >
              Muminbook UI Studio
            </Heading>
          </Flex>
          <Text fontSize={{ base: 'sm', md: 'md' }} maxW="55ch">
            Explore Muminbook’s design system and try the components that ship
            in the app.
          </Text>
        </Stack>
        <Box w="full" maxW="36rem">
          <XSearch
            size="md"
            value={search}
            onChange={setSearch}
            placeholder={searchPlaceholder}
          />
        </Box>
      </Stack>

      <Tabs.Root
        minW={0}
        unstyled
        activationMode="manual"
        value={query ? null : category}
        onValueChange={({ value }) => {
          setSearch('');
          setCategory(value);
        }}
      >
        <SidebarTabBar
          asChild
          sticky
          stickyTop="calc(-1 * var(--admin-content-padding, 0px))"
        >
          <Tabs.List aria-label="UI Studio categories">
            {categories.map(({ id, label }) => (
              <SidebarTab key={id} asChild flexShrink={0} outlineOffset="-2px">
                <Tabs.Trigger
                  value={id}
                  {...(query && id === category ? { tabIndex: 0 } : {})}
                  onClick={() => {
                    if (id === category) setSearch('');
                  }}
                >
                  {label}
                </Tabs.Trigger>
              </SidebarTab>
            ))}
          </Tabs.List>
        </SidebarTabBar>
        {query ? (
          <Stack pt={{ base: 5, md: 7 }} gap={4}>
            <Text role="status" fontSize="sm" color={icon.muted}>
              {resultCount} {resultCount === 1 ? 'result' : 'results'} for “
              {query}”
            </Text>
            {sections.length === 0 && (
              <NoMatchingResults
                height="auto"
                description="Try a component, icon or token name."
              />
            )}
            {sections.map(renderSection)}
          </Stack>
        ) : (
          <Tabs.Content value={category} pt={{ base: 5, md: 7 }}>
            {sections.map(renderSection)}
          </Tabs.Content>
        )}
      </Tabs.Root>
    </Stack>
  );
}

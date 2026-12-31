import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';
import { ExplorerSearch } from './toolbar/ExplorerSearch';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { TrashSVG } from '@muminbook/web/ui/icons/TrashSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Box, Flex } from '@chakra-ui/react';
import { useState } from 'react';
import {
  Link,
  matchPath,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { FavouriteStar } from './icons/FavouriteStar';
import { LuDownload } from 'react-icons/lu';
import { useExplorerOpenActions } from '../routing/ExplorerRoutesProvider';

const libraryViews = [
  {
    label: 'Books',
    to: 'books',
    icon: <ReadingSVG dimensions="18px" activeColor="currentColor" />,
  },
  {
    label: 'My Files',
    to: 'my-files',
    icon: <FolderSVG dimensions="18px" monochrome />,
  },
  {
    label: 'Trash',
    to: 'trash',
    icon: <TrashSVG dimensions="18px" monochrome />,
  },
];

const libraryControlHeight = '24px';

const tabStyles = {
  align: 'center',
  gap: { base: 1, md: 2 },
  px: { base: 1, md: 2 },
  fontSize: { base: 'text12', md: 'sm' },
  fontWeight: 'semibold',
  whiteSpace: 'nowrap',
  borderTopWidth: '2px',
  borderTopColor: 'transparent',
  borderBottomWidth: '2px',
} as const;

export const ExplorerHeader = () => {
  const { explorerPath } = useExplorerRoutes();
  const { pathname } = useLocation();
  const { state, surface } = useSemanticColors();
  const { bookDownloads } = useExplorerOpenActions();
  const [params, setParams] = useSearchParams();
  const filter = params.get('filter');
  const filters = [
    {
      value: 'favourites',
      label: 'Favourites',
      icon: (
        <FavouriteStar
          boxSize={{ base: '16px', md: '14px' }}
          color="inherit"
          filled={filter === 'favourites'}
        />
      ),
    },
    ...(bookDownloads
      ? [
          {
            value: 'downloads',
            label: 'Downloads',
            icon: <LuDownload size={16} />,
          },
        ]
      : []),
  ];
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <Flex
      h="reading-view-switch-height"
      flexShrink={0}
      position="sticky"
      top={0}
      zIndex="sticky"
      bg={surface.page}
      px={{ base: 2, md: 8 }}
      align="center"
      justify="space-between"
      gap={{ base: 1, md: 4 }}
    >
      <Flex
        as="nav"
        aria-label="Library views"
        h="full"
        gap={{ base: 1, md: 5 }}
        flexShrink={0}
        display={{ base: searchOpen ? 'none' : 'flex', md: 'flex' }}
      >
        {libraryViews.map(({ label, to: view, icon }) => {
          const to = explorerPath(view);
          const selected = Boolean(
            matchPath({ path: to, end: false }, pathname)
          );

          return (
            <Flex
              asChild
              key={to}
              {...tabStyles}
              color={selected ? 'brand.500' : state.default}
              _hover={{ color: selected ? 'brand.500' : state.active }}
              _focusVisible={{ color: selected ? 'brand.500' : state.active }}
              borderBottomColor={selected ? 'brand.500' : 'transparent'}
            >
              <Link to={to} aria-current={selected ? 'page' : undefined}>
                <Box
                  aria-hidden="true"
                  css={{
                    '& svg': { boxSize: { base: '14px', md: '18px' } },
                    '@media (max-width: 359px)': { display: 'none' },
                  }}
                >
                  {icon}
                </Box>
                {label}
              </Link>
            </Flex>
          );
        })}
      </Flex>
      <Flex
        align="center"
        gap={{ base: 1, md: 3 }}
        minW={0}
        w={{ base: searchOpen ? 'full' : 'auto', md: 'auto' }}
      >
        {filters.map(({ value, label, icon }) => {
          const selected = filter === value;
          return (
            <Flex
              key={value}
              as="button"
              flexShrink={0}
              align="center"
              gap={{ base: 1, md: 2 }}
              px={{ base: 1.5, md: 3 }}
              h={libraryControlHeight}
              display={{ base: searchOpen ? 'none' : 'flex', md: 'flex' }}
              fontSize={{ base: 'text12', md: 'sm' }}
              fontWeight="medium"
              aria-label={label}
              aria-pressed={selected}
              color={selected ? 'brand.500' : state.default}
              _hover={{ color: selected ? 'brand.500' : state.active }}
              _focusVisible={{
                color: selected ? 'brand.500' : state.active,
              }}
              _active={{ color: 'brand.500' }}
              onClick={() => {
                const next = new URLSearchParams(params);
                if (selected) next.delete('filter');
                else next.set('filter', value);
                setParams(next);
              }}
              cursor="pointer"
            >
              {icon}
              <Box as="span" display={{ base: 'none', md: 'inline' }}>
                {label}
              </Box>
            </Flex>
          );
        })}
        <ExplorerSearch
          height={libraryControlHeight}
          placeholder="Search books"
          onFocusChange={setSearchOpen}
          fullWidthOnMobile={searchOpen}
        />
      </Flex>
    </Flex>
  );
};

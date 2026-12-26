import { Box, chakra, Flex, Icon, useBreakpointValue } from '@chakra-ui/react';
import { useContext, useState, type ReactNode } from 'react';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import { useNavigate } from 'react-router-dom';
import { IoCloseOutline, IoRemoveOutline } from 'react-icons/io5';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { WindowMenu } from './WindowMenu';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { MuminbookSearch } from './MuminbookSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import type { WindowHeaderProps } from '@/app/windows/types';
import { muminbookSearchPlaceholder } from '@/app/brand';
import { MobileSearchButton } from './MobileSearchButton';

export const WindowNavbar = ({
  contentRef,
  endActionsRef,
  onClose,
  onMinimize,
  isWindowBusy,
  onSampleAction,
  local,
}: Omit<WindowHeaderProps, 'onMinimize'> & {
  onMinimize?: () => void;
  onSampleAction?: (label: string) => void;
  local?: { leading?: ReactNode; identity: ReactNode; actions?: ReactNode };
}) => {
  const { surface, icon, invert, border } = useSemanticColors();
  const appearance = useContext(WindowAppearanceContext)?.header;
  const HomeMark = appearance?.homeMark;
  const bgColor = surface.base;
  const iconActiveColor = icon.active;
  const invertedIconActiveColor = invert(icon.active);
  const iconHoverGray = icon.hover;
  const navigate = useNavigate();
  const [navigationRef, navigationWidth] = useParentWidth();
  const compactNavigation =
    navigationWidth < (appearance?.fullNavigationMinWidth ?? 560);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchSize = useBreakpointValue(
    { base: 'sm', md: 'xs' },
    { ssr: false }
  );
  const goHome = () =>
    onSampleAction ? onSampleAction('Dashboard') : navigate('/');
  const searchProps = {
    display: { base: searchOpen ? 'flex' : 'none', md: 'flex' },
    focused: searchOpen,
    size: searchSize,
    height: { base: 'var(--window-header-control-height)', md: 6 },
    width: '100%',
    showShortcutHint: !compactNavigation,
    onFocusChange: setSearchOpen,
    closeOnMobile: true,
  } as const;

  return (
    <Flex
      as="header"
      data-window-header=""
      data-window-header-search-open={searchOpen ? '' : undefined}
      css={[
        {
          '--window-header-control-width': '32px',
          '--window-header-control-height': '36px',
          '--window-header-control-gap': '4px',
          '--window-header-icon-size': '22px',
          '--window-header-navigation-padding': '2px',
          '--window-header-border-width': '1px',
          '--window-header-height': {
            base: 'calc(var(--window-header-control-height) + 2 * var(--window-header-navigation-padding) + var(--window-header-border-width))',
            md: '30px',
          },
          pl: { base: 1, md: 2 },
          borderBottomColor: border.default,
          '& [data-window-header-control]': {
            mdDown: {
              color: iconActiveColor,
              borderRadius: 'sm',
              _hover: { bg: iconHoverGray },
              _active: { bg: iconHoverGray },
              '&[data-window-header-control="menu"]': {
                '--window-header-icon-size':
                  'min(24px, var(--window-header-control-width))',
              },
              '&[data-window-header-control="search"]': {
                '--window-header-icon-size': '20px',
              },
              '&[data-window-header-control="appearance"]': {
                '--window-header-icon-size': '18px',
              },
              '& svg': { boxSize: 'var(--window-header-icon-size)' },
              '&:not([data-window-header-control="appearance"]) svg': {
                color: 'inherit',
              },
            },
          },
        },
        appearance?.styles,
        local && {
          mdDown: {
            '--window-header-control-width': 'clamp(34px, 10vw, 44px)',
            '--window-header-control-height': '44px',
            '--window-header-control-gap': '2px',
          },
        },
      ]}
      bgColor={bgColor}
      align="center"
      minH={{ mdDown: 'var(--window-header-height)' }}
      flexShrink={0}
      zIndex={2}
      borderBottomWidth="var(--window-header-border-width)"
      borderBottomStyle="solid"
    >
      {local ? (
        <>
          <Flex flex="1" align="center">
            {local.leading}
          </Flex>
          {local.identity}
        </>
      ) : (
        <Flex
          ref={navigationRef}
          data-window-header-navigation=""
          flex={{ base: searchOpen ? '1' : '0 1 600px', md: '0 1 600px' }}
          minW={0}
          gap={{ base: 'var(--window-header-control-gap)', md: 2 }}
          py="var(--window-header-navigation-padding)"
          align="center"
          pr={{ base: 1, md: 2 }}
        >
          {HomeMark ? (
            <chakra.button
              type="button"
              aria-label="Go to dashboard"
              data-window-header-home=""
              display={{
                base: searchOpen ? 'none' : 'inline-flex',
                md: 'inline-flex',
              }}
              flexShrink={0}
              cursor="pointer"
              borderRadius="md"
              focusVisibleRing="inside"
              onClick={goHome}
            >
              <HomeMark />
            </chakra.button>
          ) : (
            <MuminbookMark
              fit="fill"
              w={25}
              flexShrink={0}
              display={{ base: searchOpen ? 'none' : 'block', md: 'block' }}
              cursor="pointer"
              onClick={goHome}
            />
          )}

          <Box
            data-window-header-menu=""
            data-search-open={searchOpen ? '' : undefined}
            display={{ base: searchOpen ? 'none' : 'contents', md: 'contents' }}
          >
            <WindowMenu
              compact={compactNavigation}
              onSampleAction={onSampleAction}
            />
          </Box>
          {!searchOpen && (
            <MobileSearchButton
              data-window-header-control="search"
              w="var(--window-header-control-width)"
              h="var(--window-header-control-height)"
              flexShrink={0}
              onClick={() => setSearchOpen(true)}
            />
          )}
          {onSampleAction ? (
            <XSearch
              {...searchProps}
              placeholder={muminbookSearchPlaceholder}
              variant="dropdown"
            />
          ) : (
            <MuminbookSearch {...searchProps} isNavSearch />
          )}
        </Flex>
      )}
      {!local && (
        <Flex
          ref={contentRef}
          flex="1 0 auto"
          display={{ base: searchOpen ? 'none' : 'flex', md: 'flex' }}
        />
      )}

      {endActionsRef && (
        <Flex
          ref={endActionsRef}
          align="center"
          flexShrink={0}
          me="2"
          display={{ base: searchOpen ? 'none' : 'flex', md: 'flex' }}
          _empty={{ display: 'none' }}
        />
      )}
      <Flex
        h="100%"
        align={{ base: 'center', md: 'stretch' }}
        gap={{ base: 'var(--window-header-control-gap)', md: 0 }}
        data-window-header-actions=""
        flex={local ? 1 : undefined}
        minW={local ? 'max-content' : undefined}
        justify={local ? 'flex-end' : undefined}
        flexShrink={0}
        display={{ base: searchOpen ? 'none' : 'flex', md: 'flex' }}
        css={{
          '& > [data-window-header-control]': {
            w: { mdDown: 'var(--window-header-control-width)' },
            minW: { mdDown: 0 },
            h: { mdDown: 'var(--window-header-control-height)' },
            flexShrink: local ? 0 : undefined,
          },
        }}
      >
        {local?.actions}
        <DarkModeToggle variant="window" height="100%" />
        {onMinimize && (
          <chakra.button
            type="button"
            aria-label="Minimize window"
            data-window-header-control=""
            disabled={isWindowBusy}
            _hover={{ bg: iconHoverGray }}
            cursor="pointer"
            display="flex"
            alignItems="center"
            justifyContent="center"
            w="28px"
            onClick={onMinimize}
          >
            <Icon boxSize={5} color={iconActiveColor} asChild>
              <IoRemoveOutline />
            </Icon>
          </chakra.button>
        )}
        <chakra.button
          type="button"
          aria-label="Close window"
          data-window-header-control=""
          disabled={isWindowBusy}
          _hover={{ bg: { md: 'red.600' } }}
          cursor="pointer"
          display="flex"
          alignItems="center"
          justifyContent="center"
          w="28px"
          data-group=""
          onClick={onClose}
        >
          <Icon
            boxSize={5}
            color={iconActiveColor}
            _hover={{ bg: { md: 'red.600' } }}
            _groupHover={{ color: { md: invertedIconActiveColor } }}
            asChild
          >
            <IoCloseOutline />
          </Icon>
        </chakra.button>
      </Flex>
    </Flex>
  );
};

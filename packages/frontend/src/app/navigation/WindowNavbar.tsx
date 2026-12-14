import { Box, chakra, Flex, Icon } from '@chakra-ui/react';
import { useContext, useState } from 'react';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import { useNavigate } from 'react-router-dom';
import { IoCloseOutline, IoRemoveOutline } from 'react-icons/io5';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { WindowMenu } from './WindowMenu';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import type { WindowHeaderProps } from '@/app/windows/types';
import { muminbookSearchPlaceholder } from '@/app/brand';

export const WindowNavbar = ({
  contentRef,
  onClose,
  onMinimize,
  isWindowBusy,
  onSampleAction,
}: WindowHeaderProps & { onSampleAction?: (label: string) => void }) => {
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
  const goHome = () =>
    onSampleAction ? onSampleAction('Dashboard') : navigate('/');

  return (
    <Flex
      as="header"
      data-window-header=""
      css={[{ pl: 2, borderBottomColor: border.default }, appearance?.styles]}
      bgColor={bgColor}
      align="center"
      zIndex={2}
      borderBottomWidth="1px"
      borderBottomStyle="solid"
    >
      <Flex
        ref={navigationRef}
        data-window-header-navigation=""
        flex={{ base: searchOpen ? '1' : '0 1 600px', md: '0 1 600px' }}
        minW={0}
        gap={2}
        py="2px"
        align="center"
        pr={2}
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
        <XSearch
          placeholder={muminbookSearchPlaceholder}
          size="xs"
          width="100%"
          variant="dropdown"
          isNavSearch={!onSampleAction}
          showShortcutHint={!compactNavigation}
          onFocusChange={setSearchOpen}
          closeOnMobile
        />
      </Flex>
      <Flex
        ref={contentRef}
        flex="1 0 auto"
        display={{ base: searchOpen ? 'none' : 'flex', md: 'flex' }}
      />

      <Flex
        h="100%"
        data-window-header-actions=""
        flexShrink={0}
        display={{ base: searchOpen ? 'none' : 'flex', md: 'flex' }}
      >
        <DarkModeToggle variant="window" height="100%" />
        <chakra.button
          type="button"
          aria-label="Minimize window"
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
        <chakra.button
          type="button"
          aria-label="Close window"
          disabled={isWindowBusy}
          _hover={{ bg: 'red.600' }}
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
            _hover={{ bg: 'red.600' }}
            _groupHover={{ color: invertedIconActiveColor }}
            asChild
          >
            <IoCloseOutline />
          </Icon>
        </chakra.button>
      </Flex>
    </Flex>
  );
};

import { Box, chakra, Flex, Icon } from '@chakra-ui/react';
import { useState } from 'react';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import { useNavigate } from 'react-router-dom';
import { IoCloseOutline, IoRemoveOutline } from 'react-icons/io5';
import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { WindowMenu } from './WindowMenu';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import type { WindowHeaderProps } from '@/app/windows/types';

const fullNavigationMinWidth = 520;

export const WindowNavbar = ({
  contentRef,
  onClose,
  onMinimize,
  isWindowBusy,
}: WindowHeaderProps) => {
  const { surface, icon, invert, border } = useSemanticColors();
  const bgColor = surface.base;
  const iconActiveColor = icon.active;
  const invertedIconActiveColor = invert(icon.active);
  const iconHoverGray = icon.hover;
  const navigate = useNavigate();
  const [navigationRef, navigationWidth] = useParentWidth();
  const compactNavigation = navigationWidth < fullNavigationMinWidth;
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <Flex
      as="header"
      bgColor={bgColor}
      align="center"
      pl={2}
      zIndex={2}
      borderBottom="1px solid"
      borderColor={border.default}
    >
      <Flex
        ref={navigationRef}
        flex={{ base: searchOpen ? '1' : '0 1 560px', md: '0 1 560px' }}
        minW={0}
        gap={2}
        py="2px"
        align="center"
        pr={2}
      >
        <MuminbookMark
          fit="fill"
          w={25}
          flexShrink={0}
          display={{ base: searchOpen ? 'none' : 'block', md: 'block' }}
          cursor="pointer"
          onClick={() => navigate('/')}
        />

        <Box
          display={{ base: searchOpen ? 'none' : 'contents', md: 'contents' }}
        >
          <WindowMenu compact={compactNavigation} />
        </Box>
        <XSearch
          size="xs"
          width="100%"
          variant="dropdown"
          isNavSearch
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

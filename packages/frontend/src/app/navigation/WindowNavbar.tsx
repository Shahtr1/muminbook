import { chakra, Flex, Icon, Image } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { IoCloseOutline, IoRemoveOutline } from 'react-icons/io5';
import { DarkModeToggle } from '@/ui/DarkModeToggle';
import { WindowMenu } from './WindowMenu';
import { XSearch } from '@/ui/XSearch';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import type { Ref } from 'react';

export const WindowNavbar = ({
  contentRef,
  onClose,
  onMinimize,
}: {
  contentRef: Ref<HTMLDivElement>;
  onClose: () => void;
  onMinimize: () => void;
}) => {
  const { surface, icon, invert } = useSemanticColors();
  const bgColor = surface.base;
  const iconActiveColor = icon.active;
  const invertedIconActiveColor = invert(icon.active);
  const iconHoverGray = icon.hover;
  const { border } = useSemanticColors();
  const navigate = useNavigate();

  return (
    <Flex
      as="header"
      bgColor={bgColor}
      align="center"
      justify="space-between"
      pl={2}
      zIndex={2}
      borderBottom="1px solid"
      borderColor={border.default}
    >
      <Flex gap={2} py="2px" align="center" pr={2}>
        <Image
          fit="fill"
          w={25}
          src="/images/logos/logo-image.png"
          alt="Muminbook Logo"
          cursor="pointer"
          onClick={() => navigate('/')}
        />

        <WindowMenu />
        <XSearch
          size="xs"
          width="100%"
          inputVariant="wn"
          variant="dropdown"
          isNavSearch
        />
      </Flex>
      <Flex ref={contentRef} flex={1} />

      <Flex h="100%">
        <DarkModeToggle variant="window" height="100%" />
        <chakra.button
          type="button"
          aria-label="Minimize window"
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

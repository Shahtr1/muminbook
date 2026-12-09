import { Flex, Icon, Image } from '@chakra-ui/react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  onClose: (id?: string) => void;
  onMinimize: (id?: string) => void;
}) => {
  const { surface, icon, invert } = useSemanticColors();
  const bgColor = surface.base;
  const iconActiveColor = icon.active;
  const invertedIconActiveColor = invert(icon.active);
  const iconHoverGray = icon.hover;
  const { border } = useSemanticColors();
  const navigate = useNavigate();
  const location = useLocation();

  let pathArray = location.pathname.split('/');
  let typeId;
  if (pathArray && pathArray.length > 0) {
    typeId = location.pathname.split('/')[pathArray.length - 1];
  }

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
        <Flex
          _hover={{ bg: iconHoverGray }}
          cursor="pointer"
          align="center"
          justify="center"
          w="28px"
          onClick={() => onMinimize(typeId)}
        >
          <Icon boxSize={5} color={iconActiveColor} asChild>
            <IoRemoveOutline />
          </Icon>
        </Flex>
        <Flex
          _hover={{ bg: 'red.600' }}
          cursor="pointer"
          align="center"
          justify="center"
          w="28px"
          role="group"
          onClick={() => onClose(typeId)}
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
        </Flex>
      </Flex>
    </Flex>
  );
};

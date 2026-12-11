import { explorerScrollbarClassName } from '../scrollbar/ExplorerScrollbar';
import { Flex, IconButton, Menu, Portal } from '@chakra-ui/react';
import { HiDotsVertical } from 'react-icons/hi';
import type { ReactNode } from 'react';

export function ItemToolbar({
  children,
  label = 'Item actions',
  inline = false,
  zIndex,
  right = '5px',
}: {
  children?: ReactNode;
  label?: string;
  inline?: boolean;
  right?: string;
  zIndex?: string | number;
}) {
  return (
    <Flex
      zIndex={zIndex}
      position={inline ? 'static' : 'absolute'}
      top={inline ? undefined : 0}
      right={inline ? undefined : right}
      justify="center"
      align="center"
    >
      <Menu.Root positioning={{ placement: 'bottom-end' }} lazyMount>
        <Menu.Trigger asChild>
          <IconButton
            data-testid="item-toolbar-menu"
            aria-label={label}
            size="xs"
            variant="ghost"
          >
            <HiDotsVertical />
          </IconButton>
        </Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content className={explorerScrollbarClassName}>
              {children}
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
    </Flex>
  );
}

import { useExplorerRoutes } from '../../hooks/useExplorerRoutes';
import type { ReactNode } from 'react';
import { StarIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { HiDotsVertical } from 'react-icons/hi';
import { Box, Flex, Menu, useBreakpointValue, Portal } from '@chakra-ui/react';
import { useLocation } from 'react-router-dom';

export const ItemToolbar = ({
  zIndex,
  isFavourite = false,
  children,
  right = '5px',
}: {
  zIndex?: string | number;
  isFavourite?: boolean;
  children?: ReactNode;
  right?: string;
}) => {
  const { explorerPath } = useExplorerRoutes();
  const location = useLocation();
  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });
  const isFolderView =
    location.pathname.startsWith(explorerPath('my-files')) ||
    location.pathname.startsWith(explorerPath('trash'));

  return (
    <Flex
      position="absolute"
      top={isFolderView ? '0' : '8px'}
      right={right}
      gap={isFolderView ? 1 : 2}
      zIndex={zIndex ?? 'auto'}
      align="center"
    >
      {!isFolderView && (
        <StarIcon
          fontSize={isSmallScreen || isFolderView ? '11px' : '15px'}
          onClick={() => {
            console.log('favourite clicked');
          }}
          color={isFavourite ? 'brand.600' : 'gray.500'}
        />
      )}

      <Menu.Root
        positioning={{
          placement: 'bottom-start',
        }}
      >
        <Menu.Trigger
          data-testid="item-toolbar-menu"
          alignItems="center"
          cursor="pointer"
          height="100%"
          css={{
            '& > span': {
              height: '100%',
            },
          }}
          asChild
        >
          <Flex>
            <Box p={isSmallScreen ? '0px 2px' : 1}>
              <HiDotsVertical
                fontSize={isSmallScreen || isFolderView ? '11px' : '15px'}
              />
            </Box>
          </Flex>
        </Menu.Trigger>

        {children && (
          <Portal>
            <Menu.Positioner>
              <Menu.Content>{children}</Menu.Content>
            </Menu.Positioner>
          </Portal>
        )}
      </Menu.Root>
    </Flex>
  );
};

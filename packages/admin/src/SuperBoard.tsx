import { Flex, Heading } from '@chakra-ui/react';
import { matchPath, NavLink, Outlet, useLocation } from 'react-router-dom';
import { SidebarTab } from '@muminbook/web/ui/sidebar/SidebarTab';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const SuperBoard = () => {
  const { surface } = useSemanticColors();
  const { pathname } = useLocation();
  return (
    <Flex
      as="main"
      minH="full"
      w="full"
      maxW="76rem"
      mx="auto"
      direction="column"
      gap={4}
    >
      <Heading as="h1" size="2xl">
        SuperBoard
      </Heading>
      <Flex
        as="nav"
        aria-label="SuperBoard views"
        position="sticky"
        top="calc(-1 * var(--admin-content-padding))"
        zIndex={1}
        bg={surface.elevated}
        gap={5}
      >
        {['Analytics', 'Performance'].map((view) => {
          const path = `/admin/superboard/${view.toLowerCase()}`;
          return (
            <SidebarTab
              key={view}
              active={Boolean(matchPath(path, pathname))}
              asChild
            >
              <NavLink to={path} end>
                {view}
              </NavLink>
            </SidebarTab>
          );
        })}
      </Flex>
      <Outlet />
    </Flex>
  );
};

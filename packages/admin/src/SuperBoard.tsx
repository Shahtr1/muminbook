import { Flex, Heading } from '@chakra-ui/react';
import { matchPath, NavLink, Outlet, useLocation } from 'react-router-dom';
import { SidebarTab } from '@muminbook/web/ui/sidebar/SidebarTab';
import { SidebarTabBar } from '@muminbook/web/ui/sidebar/SidebarTabBar';

export const SuperBoard = () => {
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
      <SidebarTabBar
        as="nav"
        aria-label="SuperBoard views"
        sticky
        stickyTop="calc(-1 * var(--admin-content-padding, 0px))"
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
      </SidebarTabBar>
      <Outlet />
    </Flex>
  );
};

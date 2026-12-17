import spacings from '@muminbook/web/ui/theme/spacings';
import { Box, Flex } from '@chakra-ui/react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '@muminbook/web/ui/sidebar/Sidebar';
import { adminData } from './adminData';

export const Admin = () => {
  return (
    <Flex
      width="full"
      h={`calc(100dvh - ${spacings.sizes['navbar-height']} - var(--app-bottom-bar-height, 0px))`}
      overflow="hidden"
      direction={{ base: 'column', sm: 'row' }}
    >
      <Box
        as="aside"
        aria-label="Admin navigation"
        flexShrink={0}
        pe={{ sm: 4 }}
      >
        <Sidebar
          label="Admin"
          items={adminData()}
          expandedWidth="min(250px, 33vw)"
        />
      </Box>
      <Box
        role="region"
        aria-label="Admin content"
        flex="1"
        minW={0}
        minH={0}
        css={{ '--admin-content-padding': 'var(--chakra-spacing-5)' }}
        p="var(--admin-content-padding)"
        overflow="auto"
      >
        <Outlet />
      </Box>
    </Flex>
  );
};

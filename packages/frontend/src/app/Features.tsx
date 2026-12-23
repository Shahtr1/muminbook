import { Sidebar } from '@muminbook/web/ui/sidebar/Sidebar';
import { Box, Flex, useBreakpointValue } from '@chakra-ui/react';
import { Outlet } from 'react-router-dom';
import { featureData } from '@/app/navigation/featureData';

export const Features = () => {
  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });
  return (
    <Flex
      width="full"
      h="var(--app-page-content-height)"
      minH={0}
      minW={0}
      mx="auto"
      overflow="hidden"
      flexDirection={isSmallScreen ? 'column' : 'row'}
    >
      <Box as="aside" aria-label="Features navigation" flexShrink={0} minH={0}>
        <Sidebar label="Features" items={featureData()} />
      </Box>
      <Box
        role="region"
        aria-label="Features content"
        flex="1"
        minW={0}
        minH={0}
        p={!isSmallScreen ? 5 : undefined}
        overflowY="auto"
      >
        <Outlet />
      </Box>
    </Flex>
  );
};

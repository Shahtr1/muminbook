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
      mx="auto"
      overflowX="hidden"
      flexDirection={isSmallScreen ? 'column' : 'row'}
    >
      <Sidebar label="Features" items={featureData({ sidebar: true })} />
      <Box
        width="full"
        p={!isSmallScreen ? 5 : undefined}
        overflowY="auto"
        height="full"
      >
        <Outlet />
      </Box>
    </Flex>
  );
};

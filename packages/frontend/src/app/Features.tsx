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
      minW={0}
      mx="auto"
      overflowX="hidden"
      flexDirection={isSmallScreen ? 'column' : 'row'}
    >
      <Sidebar label="Features" items={featureData()} />
      <Box
        flex="1"
        minW={0}
        p={!isSmallScreen ? 5 : undefined}
        overflowY="auto"
        height="full"
      >
        <Outlet />
      </Box>
    </Flex>
  );
};

import { Flex, Heading, Link as ChakraLink } from '@chakra-ui/react';
import { NavLink, Outlet } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const SuperBoard = () => {
  const { border, text } = useSemanticColors();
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
        borderBottomWidth="1px"
        borderColor={border.default}
      >
        <ChakraLink
          asChild
          px={3}
          py={2}
          color={text.primary}
          css={{
            '&[aria-current="page"]': {
              fontWeight: 'semibold',
              borderBottom: '2px solid currentColor',
            },
          }}
        >
          <NavLink to="/admin/superboard/performance" end>
            Performance
          </NavLink>
        </ChakraLink>
      </Flex>
      <Outlet />
    </Flex>
  );
};

import { Flex, Heading, Link as ChakraLink } from '@chakra-ui/react';
import { NavLink, Outlet } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const SuperBoard = () => {
  const { border, brand, surface, text } = useSemanticColors();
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
        bg={surface.base}
        borderBottomWidth="1px"
        borderColor={border.default}
      >
        {(['Analytics', 'Performance'] as const).map((view) => (
          <ChakraLink
            key={view}
            asChild
            px={3}
            py={2}
            color={text.primary}
            borderBottom="2px solid transparent"
            css={{
              '&[aria-current="page"]': {
                color: brand.primary,
                fontWeight: 'semibold',
                borderBottomColor: 'currentColor',
              },
            }}
          >
            <NavLink to={`/admin/superboard/${view.toLowerCase()}`} end>
              {view}
            </NavLink>
          </ChakraLink>
        ))}
      </Flex>
      <Outlet />
    </Flex>
  );
};

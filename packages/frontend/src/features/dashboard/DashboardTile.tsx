import {
  Box,
  Flex,
  GridItem,
  Text,
  type GridItemProps,
} from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ReactNode } from 'react';

export const DashboardTile = ({
  children,
  colSpan = 1,
  rowSpan = 1,
  onOpen,
}: Pick<GridItemProps, 'children' | 'colSpan' | 'rowSpan'> & {
  onOpen?: () => void;
}) => {
  const { surface, border } = useSemanticColors();

  return (
    <GridItem colSpan={colSpan} rowSpan={rowSpan}>
      <Box
        asChild={Boolean(onOpen)}
        bg={surface.content}
        border="1px solid"
        borderColor={border.subtle}
        borderRadius="2xl"
        p={6}
        h="100%"
        w="100%"
        cursor={onOpen ? 'pointer' : undefined}
        focusVisibleRing="inside"
        _motionSafe={{ transition: 'all 0.25s ease' }}
        _hover={{
          bg: surface.elevated,
          borderColor: border.default,
          _motionSafe: { transform: 'translateY(-4px)' },
        }}
        display="flex"
        flexDirection="column"
        justifyContent="space-between"
      >
        {onOpen ? (
          <button type="button" onClick={onOpen}>
            {children}
          </button>
        ) : (
          children
        )}
      </Box>
    </GridItem>
  );
};

export function DashboardAppTile({
  title,
  children,
  onOpen,
}: {
  title: string;
  children: ReactNode;
  onOpen: () => void;
}) {
  const { text } = useSemanticColors();
  return (
    <DashboardTile onOpen={onOpen}>
      <Flex
        as="span"
        direction="column"
        align="center"
        justify="space-between"
        gap={4}
        h="100%"
      >
        <Text
          as="span"
          fontSize="10px"
          letterSpacing="2px"
          textTransform="uppercase"
          color={text.secondary}
        >
          {title}
        </Text>
        {children}
      </Flex>
    </DashboardTile>
  );
}

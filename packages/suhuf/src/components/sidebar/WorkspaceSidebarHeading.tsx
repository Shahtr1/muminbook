import { chakra, Flex } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ReactNode } from 'react';

export function WorkspaceSidebarHeading({
  title,
  icon,
}: {
  title: string;
  icon: ReactNode;
}) {
  const { surface, border, icon: sidebarIcon } = useSemanticColors();

  return (
    <Flex
      align="center"
      gap={2}
      px={1.5}
      pt={1}
      pb={2}
      mb={1.5}
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor={border.subtle}
      color={sidebarIcon.active}
    >
      <Flex
        aria-hidden="true"
        align="center"
        justify="center"
        boxSize="24px"
        flexShrink={0}
        bg={surface.content}
        borderWidth="1px"
        borderColor={border.subtle}
        borderRadius="md"
      >
        {icon}
      </Flex>
      <chakra.h2
        fontSize="14px"
        fontWeight="semibold"
        lineHeight="short"
        truncate
      >
        {title}
      </chakra.h2>
    </Flex>
  );
}

import { chakra, Flex } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ReactNode } from 'react';

export function WorkspaceSidebarHeading({
  title,
  icon,
  actions,
  selected,
  onSelect,
}: {
  title: string;
  icon: ReactNode;
  actions?: ReactNode;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { surface, border, icon: sidebarIcon } = useSemanticColors();
  const label = (
    <>
      <Flex
        as="span"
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
      <chakra.span truncate>{title}</chakra.span>
    </>
  );

  return (
    <Flex
      align="center"
      gap={actions ? 1 : 2}
      px={1.5}
      pt={1}
      pb={2}
      mb={1.5}
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor={border.subtle}
      color={sidebarIcon.active}
    >
      <chakra.h2
        aria-label={onSelect ? title : undefined}
        fontSize="14px"
        fontWeight="semibold"
        lineHeight="short"
        display="flex"
        alignItems="center"
        minW={0}
        gap={2}
      >
        {onSelect ? (
          <chakra.button
            type="button"
            aria-current={selected ? 'location' : undefined}
            onClick={onSelect}
            display="flex"
            alignItems="center"
            minW={0}
            gap={1.5}
            borderRadius="md"
            cursor="pointer"
            focusVisibleRing="inside"
          >
            {label}
          </chakra.button>
        ) : (
          label
        )}
      </chakra.h2>
      {actions}
    </Flex>
  );
}

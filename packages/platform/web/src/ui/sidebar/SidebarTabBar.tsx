import { Flex, type FlexProps } from '@chakra-ui/react';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export function SidebarTabBar({
  sticky = false,
  stickyTop = 0,
  ...props
}: FlexProps & { sticky?: boolean; stickyTop?: FlexProps['top'] }) {
  const { surface } = useSemanticColors();
  return (
    <Flex
      bg={surface.elevated}
      gap={5}
      minW={0}
      overflowX="auto"
      {...(sticky && { position: 'sticky', top: stickyTop, zIndex: 1 })}
      {...props}
    />
  );
}

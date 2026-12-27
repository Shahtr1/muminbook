import type { ComponentType, ReactNode } from 'react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { Flex, Text, useBreakpointValue } from '@chakra-ui/react';
import { useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export interface NavbarItem {
  id: string;
  label: string;
  link: string;
  icon: ComponentType<IconProps>;
  active?: boolean;
}

export const NavItem = ({
  item,
  activeBorderColor,
  children,
  onClick,
}: {
  item: NavbarItem;
  activeBorderColor?: string;
  children?: ReactNode;
  onClick?: () => void;
}) => {
  const { state } = useSemanticColors();
  const activeColor = state.active;
  const defaultColor = state.default;
  const isMdScreen = useBreakpointValue({
    base: true,
    md: false,
  });

  const [hovering, setHovering] = useState(false);
  const IconComponent = item.icon;

  return (
    <Flex
      as="span"
      gap={0}
      key={item.id}
      flexDir="column"
      onClick={onClick}
      justify={{ base: 'center', md: 'end' }}
      pr={{ base: 1, md: 'unset' }}
      align="center"
      h="100%"
      w={{
        base: 'var(--muminbook-nav-action-width, 45px)',
        md: '80px',
      }}
      borderBottom="2px solid"
      borderColor={
        item.active ? (activeBorderColor ?? activeColor) : 'transparent'
      }
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      cursor="pointer"
      position="relative"
    >
      <IconComponent
        active={hovering || item.active}
        dimensions={isMdScreen ? '25px' : '20px'}
      />

      {children ? (
        children
      ) : (
        <Text
          as="span"
          display={{ base: 'none', md: 'block' }}
          fontSize="xs"
          fontWeight="medium"
          color={item.active || hovering ? activeColor : defaultColor}
        >
          {item.label}
        </Text>
      )}
    </Flex>
  );
};

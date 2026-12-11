import type { ComponentType, ReactElement } from 'react';
import type { NavbarItem } from './NavItem';
import { chakra, Flex, Text } from '@chakra-ui/react';
import { ChevronDownIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { useState } from 'react';
import { NavItem } from '@/app/navigation/NavItem';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export interface NavMenuProps {
  children: ReactElement;
  onOpen: () => void;
  onClose: () => void;
}
export const NavMenuItem = ({
  item,
  active,
  MenuComponent,
  showIcon,
}: {
  item: NavbarItem;
  active: boolean;
  MenuComponent: ComponentType<NavMenuProps>;
  showIcon?: boolean;
}) => {
  const { state } = useSemanticColors();
  const [openMenu, setOpenMenu] = useState<string | false | null>(false);
  const [hoverMenu, setHoverMenu] = useState<string | false | null>(false);

  const activeColor = state.active;
  const defaultColor = state.default;

  return (
    <MenuComponent
      key={item.id}
      onOpen={() => setOpenMenu(item.id)}
      onClose={() => setOpenMenu(null)}
    >
      <chakra.button
        type="button"
        aria-label={item.label}
        display="flex"
        height="100%"
        onMouseEnter={() => setHoverMenu(item.id)}
        onMouseLeave={() => setHoverMenu(null)}
      >
        <NavItem
          item={{
            ...item,
            active: Boolean(openMenu) || hoverMenu === item.id || active,
          }}
          activeBorderColor={
            openMenu || (hoverMenu === item.id && !active)
              ? 'transparent'
              : undefined
          }
        >
          <Flex as="span" align="end">
            <Text
              as="span"
              display={{ base: 'none', md: 'block' }}
              fontSize="xs"
              fontWeight="medium"
              color={
                openMenu || hoverMenu === item.id || active
                  ? activeColor
                  : defaultColor
              }
            >
              {item.label}
            </Text>
            {showIcon && (
              <ChevronDownIcon
                color={
                  openMenu || hoverMenu === item.id ? activeColor : defaultColor
                }
                display={{ base: 'none', md: 'block' }}
              />
            )}
          </Flex>
        </NavItem>
      </chakra.button>
    </MenuComponent>
  );
};

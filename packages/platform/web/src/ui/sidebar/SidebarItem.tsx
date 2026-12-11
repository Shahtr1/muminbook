import type { ComponentType } from 'react';
import type { IconProps } from '../icons/SVG';
import { Flex, Menu, Portal, Text, useBreakpointValue } from '@chakra-ui/react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { forwardRef } from 'react';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export interface SidebarEntry {
  label: string;
  link?: string;
  asLink?: boolean;
  action?: () => void;
  icon?: ComponentType<IconProps>;
  items?: SidebarEntry[];
}

interface SidebarItemProps {
  item: SidebarEntry;
  isOpen: boolean;
  active: boolean;
  activePath?: string;
  fontSize?: string;
  fontWeight?: string;
  isSubItem?: boolean;
  isMenu?: boolean;
}

export const SidebarItem = forwardRef<HTMLDivElement, SidebarItemProps>(
  (
    {
      item,
      isOpen,
      active,
      activePath,
      fontSize,
      fontWeight,
      isSubItem = false,
      isMenu = false,
    },
    ref
  ) => {
    const { text } = useSemanticColors();
    const location = useLocation();
    const handleActionClick = () => {
      if (item.action) item.action();
      else if (item.link) navigate(item.link);
    };
    const textColor = text.primary;
    const isSmallScreen = useBreakpointValue({
      base: true,
      sm: false,
    });
    const navigate = useNavigate();

    const subItems = item.items || [];

    if (!fontSize) {
      fontSize = isSmallScreen ? 'text12' : isOpen ? '18px' : '11px';
    }

    if (!fontWeight) {
      fontWeight = isSmallScreen ? '500' : '600';
    }

    const getPadding = () => {
      let padding;
      if (isOpen) {
        padding = '10px 15px';
        if (isSubItem) {
          padding = '10px 30px';
        }
      } else if (isSubItem) {
      } else {
        padding = '5px';
      }

      if (!isSubItem && isSmallScreen) {
        padding = '10px';
      }
      return padding;
    };

    const parentContent = (isMenu, ref) => {
      const menuButtonStyles = {
        css: {
          '& > span': {
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '10px',
            alignItems: 'center',
          },
        },
      };

      const padding = getPadding();
      const link = item.asLink && subItems.length === 0 ? item.link : undefined;
      const isActionButton =
        !link && subItems.length === 0 && Boolean(item.action);
      const isButton = isMenu || isActionButton;

      return (
        <Flex
          ref={ref}
          as={link ? Link : isButton ? 'button' : undefined}
          {...(link
            ? {
                to: link,
                'aria-current': active ? ('page' as const) : undefined,
              }
            : isButton
              ? { type: 'button' }
              : {})}
          align="center"
          justify={isOpen ? 'flex-start' : 'center'}
          gap={2}
          cursor="pointer"
          padding={padding}
          borderLeft={
            !isSubItem && !isSmallScreen
              ? active
                ? '4px solid'
                : '4px solid transparent'
              : undefined
          }
          borderBottom={
            isSmallScreen
              ? active
                ? '2px solid'
                : '2px solid transparent'
              : undefined
          }
          borderColor={active ? 'brand.500' : 'transparent'}
          onClick={
            link
              ? undefined
              : () => subItems.length === 0 && handleActionClick()
          }
          direction={isOpen ? 'row' : 'column'}
          border={(!isOpen && !isSmallScreen) || isSubItem ? 'none' : undefined}
          {...(isMenu ? menuButtonStyles : {})}
        >
          {!isSmallScreen && item.icon && (
            <item.icon
              activeColor={active ? 'brand.500' : textColor}
              dimensions={isOpen ? '20px' : '25px'}
            />
          )}
          <Text
            color={active ? 'brand.500' : textColor}
            fontSize={fontSize}
            fontWeight={fontWeight}
            whiteSpace="nowrap"
          >
            {item.label}
          </Text>
        </Flex>
      );
    };

    const menuContent = (isMenu = false) => {
      const menuListStyles = {
        minW: '120px',
        gap: '10px',
        padding: '20px',
      };
      const entries = (
        <>
          {subItems &&
            subItems.map((subItem, index) => {
              const active = (activePath ?? location.pathname) === subItem.link;
              return (
                <SidebarItem
                  key={index}
                  item={subItem}
                  isOpen={isOpen}
                  active={active}
                  activePath={activePath}
                  fontSize="text13"
                  isSubItem={true}
                ></SidebarItem>
              );
            })}
        </>
      );
      const trigger = parentContent(isMenu, ref);
      if (!isMenu)
        return (
          <Flex flexDir="column">
            {trigger}
            {entries}
          </Flex>
        );

      return (
        <Menu.Root
          positioning={{ placement: isSmallScreen ? 'bottom' : 'right' }}
        >
          <Menu.Trigger asChild>{trigger}</Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content display="flex" flexDir="column" {...menuListStyles}>
                {entries}
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
      );
    };

    return menuContent(subItems.length > 0 && (!isOpen || isSmallScreen));
  }
);

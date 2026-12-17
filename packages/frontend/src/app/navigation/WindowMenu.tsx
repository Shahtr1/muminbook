import {
  Badge,
  Box,
  Flex,
  Icon,
  Menu,
  Text,
  chakra,
  Portal,
} from '@chakra-ui/react';
import { needsSecurityAttention, type User } from '@/features/account/types';
import { useNavigate } from 'react-router-dom';
import { useContext, useState } from 'react';
import { userData } from './userData';
import { notificationsData } from '@/app/navigation/notificationsData';
import { featureData } from '@/app/navigation/featureData';
import { AUTH } from '@/features/auth/useAuth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { IoChevronForwardOutline, IoMenuOutline } from 'react-icons/io5';
import { navItems } from '@/app/navigation/navbarData';
import { logout } from '@/features/auth/auth.service';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';

const menuRow = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  textAlign: 'start',
  w: 'full',
  gap: 2,
  p: '3px',
  minH: { mdDown: '32px' },
  whiteSpace: 'nowrap',
} as const;

export const WindowMenu = ({
  compact,
  onSampleAction,
}: {
  compact: boolean;
  onSampleAction?: (label: string) => void;
}) => {
  const { icon, border } = useSemanticColors();
  const menuAppearance = useContext(WindowAppearanceContext)?.menu;
  const iconActiveColor = icon.active;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData<User>([AUTH]);
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);

  const { mutate: signOut } = useMutation({
    mutationFn: logout,
    onMutate: () => {
      queryClient.clear();
    },
    onSettled: () => {
      navigate('/login', { replace: true });
    },
  });

  const separatorColor = border.subtle;

  const handleActionClick = (item) => {
    if (onSampleAction) onSampleAction(item.label);
    else if (item.action) item.action();
    else if (item.link) navigate(item.link);
  };

  const userMenuWithLogout = [
    ...userData.filter(
      (item) =>
        !item.roles || item.roles.some((role) => user?.roles.includes(role))
    ),
    {
      id: 'logout',
      label: 'Logout',
      action: signOut,
    },
  ];

  const itemMap = {
    user: userMenuWithLogout,
    notifications: notificationsData,
    features: featureData(),
  };

  const parentItems = navItems(user);

  const menuList = (list, label?: string, submenuId?: string) => {
    return (
      <Menu.Root
        variant={menuAppearance?.variant}
        lazyMount
        unmountOnExit
        open={submenuId ? openSubmenu === submenuId : undefined}
        onOpenChange={({ open }) => {
          if (submenuId) {
            setOpenSubmenu((current) =>
              open ? submenuId : current === submenuId ? null : current
            );
          } else if (!label) {
            setOpenSubmenu(null);
          }
        }}
        onInteractOutside={
          submenuId
            ? (event) => {
                const target = event.detail.originalEvent.target;
                // A sibling trigger switches the submenu on click.
                if (
                  target instanceof Element &&
                  target.closest('[data-window-submenu-trigger]')
                ) {
                  event.preventDefault();
                }
              }
            : undefined
        }
        positioning={{
          placement: submenuId ? 'right-start' : 'bottom-start',
        }}
      >
        {submenuId ? (
          <Menu.TriggerItem
            {...menuRow}
            css={menuAppearance?.item}
            data-window-submenu-trigger=""
          >
            <Text
              as="span"
              color={menuAppearance?.labelColor}
              fontSize="text12"
            >
              {label}
            </Text>
            <Icon
              boxSize="9px"
              flexShrink={0}
              color={iconActiveColor}
              aria-hidden="true"
              asChild
            >
              <IoChevronForwardOutline />
            </Icon>
          </Menu.TriggerItem>
        ) : (
          <Menu.Trigger
            alignItems="center"
            justifyContent="center"
            cursor="pointer"
            h={{
              base: 'var(--window-header-control-height, 36px)',
              md: '100%',
            }}
            asChild
          >
            <chakra.button
              type="button"
              aria-label={label ?? 'Window navigation'}
              data-window-header-control={label ? undefined : 'menu'}
              flexShrink={0}
            >
              <Flex
                align="center"
                justify="center"
                w={
                  label
                    ? 'auto'
                    : {
                        base: 'var(--window-header-control-width, 32px)',
                        md: '28px',
                      }
                }
              >
                {label ? (
                  <Text
                    color={menuAppearance?.labelColor}
                    p="3px"
                    fontSize="text12"
                  >
                    {label}
                  </Text>
                ) : (
                  <Icon boxSize={5} color={iconActiveColor} asChild>
                    <IoMenuOutline />
                  </Icon>
                )}
              </Flex>
            </chakra.button>
          </Menu.Trigger>
        )}
        <Portal>
          <Menu.Positioner>
            <Menu.Content css={menuAppearance?.content}>
              {list.map((it) => {
                if (itemMap[it.id])
                  return (
                    <Box key={it.id} w="full">
                      {menuList(itemMap[it.id], it.label, it.id)}
                    </Box>
                  );
                else
                  return (
                    <Menu.Item
                      key={it.id}
                      {...menuRow}
                      css={menuAppearance?.item}
                      onSelect={() => handleActionClick(it)}
                      borderTop={it.id === 'logout' ? '1px solid' : undefined}
                      borderBottom={
                        it.id === 'logout' ? '1px solid' : undefined
                      }
                      borderColor={
                        it.id === 'logout' ? separatorColor : undefined
                      }
                      value={String(it.id)}
                    >
                      <Flex as="span" align="center" gap={2}>
                        {menuAppearance?.showItemIcons !== false &&
                          it.windowMenuIcon && (
                            <it.windowMenuIcon
                              dimensions="18px"
                              activeColor={iconActiveColor}
                            />
                          )}
                        <Text
                          fontSize="text12"
                          color={
                            it.id === 'logout'
                              ? 'red.500'
                              : menuAppearance?.labelColor
                          }
                          fontWeight={it.id === 'logout' ? 'medium' : undefined}
                        >
                          {it.label}
                        </Text>
                      </Flex>
                      {it.id === 'profile' && needsSecurityAttention(user) && (
                        <Badge colorPalette="orange">Attention</Badge>
                      )}
                    </Menu.Item>
                  );
              })}
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
    );
  };

  const desktopNav = () => {
    {
      return parentItems.map((it) => {
        if (itemMap[it.id])
          return <Box key={it.id}>{menuList(itemMap[it.id], it.label)}</Box>;
        else
          return (
            <Text
              key={it.id}
              color={menuAppearance?.labelColor}
              cursor="pointer"
              p="3px"
              fontSize="text12"
              onClick={() => handleActionClick(it)}
            >
              {it.label}
            </Text>
          );
      });
    }
  };

  return compact ? menuList(parentItems) : desktopNav();
};

import { Box, Flex, Icon, Menu, Text, chakra, Portal } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { userData } from './userData';
import { notificationsData } from '@/app/navigation/notificationsData';
import { featureData } from '@/app/navigation/featureData';
import { AUTH } from '@/features/auth/useAuth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { IoChevronForwardOutline, IoMenuOutline } from 'react-icons/io5';
import { navItems } from '@/app/navigation/navbarData';
import { logout } from '@/features/auth/auth.service';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

const menuRow = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  textAlign: 'start',
  w: 'full',
  gap: 2,
  p: '3px',
  whiteSpace: 'nowrap',
} as const;

export const WindowMenu = ({ compact }: { compact: boolean }) => {
  const { icon, border, usesEditorControls } = useSemanticColors();
  const controlVariant = usesEditorControls ? 'wn' : undefined;
  const iconActiveColor = icon.active;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData([AUTH]);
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
    if (item.action) item.action();
    else if (item.link) navigate(item.link);
  };

  const userMenuWithLogout = [
    ...userData,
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
        variant={controlVariant}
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
          <Menu.TriggerItem {...menuRow} data-window-submenu-trigger="">
            <Text as="span" variant={controlVariant} fontSize="text12">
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
            height="100%"
            asChild
          >
            <chakra.button
              type="button"
              aria-label={label ?? 'Window navigation'}
              flexShrink={0}
            >
              <Flex align="center" justify="center" w={label ? 'auto' : '28px'}>
                {label ? (
                  <Text variant={controlVariant} p="3px" fontSize="text12">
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
            <Menu.Content>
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
                      <Text
                        variant={controlVariant}
                        fontSize="text12"
                        color={it.id === 'logout' ? 'red.500' : undefined}
                        fontWeight={it.id === 'logout' ? 'medium' : undefined}
                      >
                        {it.label}
                      </Text>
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
              variant={controlVariant}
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

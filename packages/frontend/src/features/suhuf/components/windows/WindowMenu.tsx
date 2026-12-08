import {
  Box,
  Flex,
  Icon,
  Menu,
  Text,
  useBreakpointValue,
  Portal,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { userData } from '@/app/navigation/userData';
import { notificationsData } from '@/app/navigation/notificationsData';
import { featureData } from '@/app/navigation/featureData';
import { AUTH } from '@/features/auth/useAuth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { IoChevronForwardOutline, IoMenuOutline } from 'react-icons/io5';
import { navItems } from '@/app/navigation/navbarData';
import { logout } from '@/features/auth/auth.service';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const WindowMenu = () => {
  const { icon, surface, border } = useSemanticColors();
  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });
  const hoverGray = icon.hover;
  const bgColor = surface.base;
  const iconActiveColor = icon.active;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData([AUTH]);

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

  const menuList = (list, label?: string, isSubMenu = false) => {
    return (
      <Menu.Root
        lazyMount
        unmountOnExit
        positioning={{
          placement: isSubMenu ? 'right-start' : 'bottom-start',
        }}
      >
        <Menu.Trigger
          alignItems="center"
          justifyContent="center"
          cursor="pointer"
          height="100%"
          css={{
            '& > span': {
              height: '100%',
            },
          }}
          asChild
        >
          <Flex>
            <Flex
              _hover={{ bg: 'red.600' }}
              cursor="pointer"
              align="center"
              justify={isSubMenu ? 'space-between' : 'center'}
              w={label ? 'auto' : '28px'}
              role="group"
              onClick={close}
            >
              {label ? (
                <>
                  <Text variant="wn" cursor="pointer" p="3px" fontSize="text12">
                    {label}
                  </Text>
                  {isSubMenu && (
                    <Box pr="3px">
                      <Icon boxSize="9px" color={iconActiveColor} asChild>
                        <IoChevronForwardOutline />
                      </Icon>
                    </Box>
                  )}
                </>
              ) : (
                <Icon boxSize={5} color={iconActiveColor} asChild>
                  <IoMenuOutline />
                </Icon>
              )}
            </Flex>
          </Flex>
        </Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content>
              {list.map((it) => {
                if (itemMap[it.id])
                  return (
                    <Box key={it.id}>
                      {menuList(itemMap[it.id], it.label, true)}
                    </Box>
                  );
                else
                  return (
                    <Menu.Item
                      key={it.id}
                      display="flex"
                      alignItems="center"
                      whiteSpace="nowrap"
                      _hover={{ bg: hoverGray }}
                      w="100%"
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
                        variant="wn"
                        p="3px"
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
              variant="wn"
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

  return isSmallScreen ? menuList(parentItems) : desktopNav();
};

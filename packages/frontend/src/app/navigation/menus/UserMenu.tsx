import type { User } from '@/features/account/types';
import {
  Flex,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Text,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AUTH } from '@/features/auth/useAuth';
import { XDivider } from '@/ui/XDivider';
import { userData } from '@/app/navigation/userData';
import { logout } from '@/features/auth/auth.service';

export const UserMenu = ({
  children,
  onOpen,
  onClose,
  onMouseEnter,
  onMouseLeave,
}) => {
  const queryClient = useQueryClient();
  const user = queryClient.getQueryData<User>([AUTH]);
  const navigate = useNavigate();
  const roles = user?.roles || [];

  const username = user?.firstname + ' ' + user?.lastname;

  const { mutate: signOut } = useMutation({
    mutationFn: logout,
    onMutate: () => {
      queryClient.clear();
    },
    onSettled: () => {
      navigate('/login', { replace: true });
    },
  });

  return (
    <Menu
      isLazy
      placement="bottom-end"
      variant="underline"
      onOpen={onOpen}
      onClose={onClose}
    >
      <MenuButton
        as={Flex}
        align="center"
        cursor="pointer"
        height="100%"
        sx={{
          '> span': {
            height: '100%',
          },
        }}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        {children}
      </MenuButton>

      <MenuList minW="150px" maxW="250px">
        <Text
          fontSize="17px"
          fontWeight="medium"
          px={2.5}
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
          maxW="230px"
          display="block"
          pb={2}
        >
          {username}
        </Text>

        <XDivider />

        <Text
          fontSize="14px"
          fontWeight="medium"
          pl={2.5}
          pt={1}
          color="text.secondary"
        >
          Account
        </Text>

        {userData
          .filter(
            (item) =>
              !item.roles || item.roles.some((role) => roles.includes(role))
          )
          .map((item) => (
            <MenuItem py={1} key={item.id} onClick={() => navigate(item.link)}>
              <Text fontSize="text13">{item.label}</Text>
            </MenuItem>
          ))}

        <XDivider />

        <MenuItem color="red.500" fontWeight="medium" onClick={() => signOut()}>
          Logout
        </MenuItem>
      </MenuList>
    </Menu>
  );
};

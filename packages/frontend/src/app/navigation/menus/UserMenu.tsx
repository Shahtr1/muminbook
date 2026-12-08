import type { User } from '@/features/account/types';
import { Flex, Menu, Text, Portal } from '@chakra-ui/react';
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
    <Menu.Root
      lazyMount
      unmountOnExit
      variant="underline"
      onOpenChange={({ open }) => {
        if (open) {
          onOpen?.();
        } else {
          onClose?.();
        }
      }}
      positioning={{
        placement: 'bottom-end',
      }}
    >
      <Menu.Trigger
        alignItems="center"
        cursor="pointer"
        height="100%"
        css={{
          '& > span': {
            height: '100%',
          },
        }}
        asChild
      >
        <Flex onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
          {children}
        </Flex>
      </Menu.Trigger>

      <Portal>
        <Menu.Positioner>
          <Menu.Content>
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
                <Menu.Item
                  py={1}
                  key={item.id}
                  onSelect={() => navigate(item.link)}
                  value="item-0"
                >
                  <Text fontSize="text13">{item.label}</Text>
                </Menu.Item>
              ))}

            <XDivider />

            <Menu.Item
              color="red.500"
              fontWeight="medium"
              onSelect={() => signOut()}
              value="item-1"
            >
              Logout
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

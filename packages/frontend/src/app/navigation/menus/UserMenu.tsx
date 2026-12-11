import { needsSecurityAttention, type User } from '@/features/account/types';
import { Badge, Menu, Text, Portal } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AUTH } from '@/features/auth/useAuth';
import { XDivider } from '@muminbook/web/ui/XDivider';
import { userData } from '@/app/navigation/userData';
import { logout } from '@/features/auth/auth.service';
import type { NavMenuProps } from '@/app/navigation/NavMenuItem';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const UserMenu = ({ children, onOpen, onClose }: NavMenuProps) => {
  const queryClient = useQueryClient();
  const { border } = useSemanticColors();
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
      <Menu.Trigger asChild>{children}</Menu.Trigger>

      <Portal>
        <Menu.Positioner>
          <Menu.Content
            minWidth="150px"
            maxWidth="250px"
            px={0}
            pt={2}
            pb={0}
            borderWidth="1px"
            borderColor={border.subtle}
          >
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
                  px={3}
                  py={1}
                  key={item.id}
                  onSelect={() => navigate(item.link)}
                  value={item.id}
                  _hover={{
                    textDecoration: 'none',
                    '& > [data-part=item-text]': {
                      textDecoration: 'underline',
                    },
                  }}
                >
                  <Menu.ItemText fontSize="text13">{item.label}</Menu.ItemText>
                  {item.id === 'profile' && needsSecurityAttention(user) && (
                    <Badge colorPalette="orange" ms="auto" whiteSpace="normal">
                      Attention
                    </Badge>
                  )}
                </Menu.Item>
              ))}

            <XDivider />

            <Menu.Item
              px={3}
              py={2.5}
              fontWeight="medium"
              onSelect={() => signOut()}
              value="logout"
            >
              <Text color="red.500">Logout</Text>
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

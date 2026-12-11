import { Menu, Text, Portal } from '@chakra-ui/react';
import { XDivider } from '@muminbook/web/ui/XDivider';
import { useNavigate } from 'react-router-dom';
import { notificationsData } from '@/app/navigation/notificationsData';
import type { NavMenuProps } from '@/app/navigation/NavMenuItem';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const NotificationMenu = ({
  children,
  onOpen,
  onClose,
}: NavMenuProps) => {
  const navigate = useNavigate();
  const { border } = useSemanticColors();
  return (
    <Menu.Root
      lazyMount
      unmountOnExit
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
            width="300px"
            maxWidth="var(--available-width)"
            minWidth="0"
            px={0}
            py={2}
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
              Notifications
            </Text>

            <XDivider />

            {notificationsData.map((item) => (
              <Menu.Item
                key={item.id}
                px={3}
                py={1.5}
                onSelect={() => navigate(item.link)}
                value={String(item.id)}
              >
                <Text fontSize="text13">{item.label}</Text>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

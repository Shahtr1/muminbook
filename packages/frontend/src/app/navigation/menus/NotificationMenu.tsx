import { Flex, Menu, Text, Portal } from '@chakra-ui/react';
import { XDivider } from '@/ui/XDivider';
import { useNavigate } from 'react-router-dom';
import { notificationsData } from '@/app/navigation/notificationsData';

export const NotificationMenu = ({
  children,
  onOpen,
  onClose,
  onMouseEnter,
  onMouseLeave,
}) => {
  const navigate = useNavigate();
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
              Notifications
            </Text>

            <XDivider />

            {notificationsData.map((item) => (
              <Menu.Item
                key={item.id}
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

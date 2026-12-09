import { Grid, Menu, Text, Portal } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { featureData } from '@/app/navigation/featureData';
import type { NavMenuProps } from '@/app/navigation/NavMenuItem';

export const FeaturesMenu = ({ children, onOpen, onClose }: NavMenuProps) => {
  const navigate = useNavigate();
  const handleFeatureClick = (item) => {
    if (item.action) item.action();
    else if (item.link) navigate(item.link);
  };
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
          <Menu.Content>
            <Grid templateColumns="repeat(2, 1fr)" gap={2}>
              {featureData().map((item) => (
                <Menu.Item
                  key={item.id}
                  display="flex"
                  alignItems="center"
                  gap={2}
                  px={3}
                  whiteSpace="nowrap"
                  h={10}
                  value={item.id}
                  onSelect={() => handleFeatureClick(item)}
                >
                  <item.icon dimensions="20px" activeColor="brand.500" />
                  <Text color="brand.500" fontWeight="medium">
                    {item.label}
                  </Text>
                </Menu.Item>
              ))}
            </Grid>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

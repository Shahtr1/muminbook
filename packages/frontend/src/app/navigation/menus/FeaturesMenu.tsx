import { Box, Flex, Grid, Menu, Text, Portal } from '@chakra-ui/react';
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
            <Grid
              templateColumns={{
                base: 'repeat(2, 1fr)',
                sm: 'repeat(3, 1fr)',
              }}
              gap={{ base: 2, sm: 5 }}
            >
              {featureData().map((item) => (
                <Menu.Item
                  key={item.id}
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  flexShrink={0}
                  whiteSpace="nowrap"
                  h={50}
                  value={item.id}
                  onSelect={() => handleFeatureClick(item)}
                >
                  <Flex borderRadius="sm" padding={3} align="center" gap={2}>
                    {item.isWindowApp ? (
                      <item.icon />
                    ) : (
                      <Box
                        backgroundColor="brand.500"
                        padding={1}
                        borderRadius="sm"
                      >
                        <item.icon activeColor="white" />
                      </Box>
                    )}
                    <Text
                      color="brand.500"
                      fontWeight="medium"
                      ml={2}
                      mx="auto"
                    >
                      {item.label}
                    </Text>
                  </Flex>
                </Menu.Item>
              ))}
            </Grid>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};

import { Box, Flex, Grid, Menu, Text, Portal } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { featureData } from '@/app/navigation/featureData';

export const FeaturesMenu = ({
  children,
  onOpen,
  onClose,
  onMouseEnter,
  onMouseLeave,
}) => {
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
                >
                  <Flex
                    onClick={() => handleFeatureClick(item)}
                    borderRadius="sm"
                    padding={3}
                    align="center"
                    gap={2}
                  >
                    <Box
                      backgroundColor="brand.500"
                      padding={1}
                      borderRadius="sm"
                    >
                      <item.icon activeColor="white" />
                    </Box>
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

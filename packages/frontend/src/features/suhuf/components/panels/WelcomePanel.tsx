import { Box, chakra, Flex, Text, useBreakpointValue } from '@chakra-ui/react';
import { suhufIdentity } from '@/features/suhuf/suhufIdentity';
import { sidebarMenuData } from '@/features/suhuf/components/sidebar/sidebarMenuData';
import { useSuhufSidebar } from '@/features/suhuf/hooks/useSuhufSidebar';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const WelcomePanel = () => {
  const { icon, surface } = useSemanticColors();
  const { activeTab, isOpen, toggleTab } = useSuhufSidebar();

  const secondaryColor = surface.gutter;
  const suhufLogoSize = useBreakpointValue({
    base: '90px',
    sm: '130px',
  });
  const primaryColor = icon.default;
  const bgColor = surface.content;

  return (
    <Flex
      as="section"
      aria-label="Suhuf welcome"
      className={suhufScrollbarClassName}
      height="100%"
      overflowY="auto"
      bgColor={bgColor}
      flexDir="column"
    >
      <Box
        flex="1"
        display="flex"
        justifyContent="center"
        alignItems="center"
        flexDir="column"
        px={4}
        py={6}
      >
        <suhufIdentity.icon dimensions={suhufLogoSize} />
        <Text
          fontSize={{ base: '17px', sm: '22px' }}
          fontWeight="semibold"
          color={secondaryColor}
          overflow="hidden"
          mb={2}
          textAlign="center"
        >
          Welcome to Suhuf
        </Text>

        <Flex w="80%" flexDir="column" gap={2}>
          <Flex flexDir="column">
            <Text fontSize={{ base: '15px', sm: '18px' }} color={primaryColor}>
              Built for seekers.
            </Text>
            <Text fontSize={{ base: '15px', sm: '18px' }} color={primaryColor}>
              Start
            </Text>
          </Flex>

          {sidebarMenuData.map(({ key, label, icon: Icon, description }) => (
            <chakra.button
              key={key}
              type="button"
              aria-label={label}
              aria-pressed={activeTab.key === key && isOpen}
              display="flex"
              alignItems="center"
              textAlign="start"
              mb={2}
              cursor="pointer"
              onClick={() => toggleTab(key)}
              color="brand.500"
              gap={2}
              data-group=""
            >
              <Flex as="span" flexShrink={0}>
                <Icon size="20px" />
              </Flex>
              <Flex as="span" flexDir="column">
                <Text
                  as="span"
                  fontSize={{ base: '14px', sm: '17px' }}
                  color="brand.500"
                  _groupHover={{ textDecoration: 'underline' }}
                >
                  {label}
                </Text>
                <Text as="span" fontSize="text12" color={primaryColor}>
                  {description}
                </Text>
              </Flex>
            </chakra.button>
          ))}
        </Flex>
      </Box>
    </Flex>
  );
};

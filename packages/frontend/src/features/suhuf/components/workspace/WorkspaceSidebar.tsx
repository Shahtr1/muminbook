import { Flex, Text, VStack } from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { useCallback, useEffect, useMemo } from 'react';
import { sidebarMenuData } from '@/features/suhuf/components/sidebar/sidebarMenuData';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const WorkspaceSidebar = () => {
  const { layout, updateLayout } = useSuhufWorkspaceContext();
  const { border, surface, icon } = useSemanticColors();

  const iconActiveColor = icon.active;
  const iconColor = icon.default;
  const bgColor = surface.base;

  const width = '150px';

  const activeTab = layout?.leftTab;
  const isOpen = layout?.isLeftTabOpen;

  /**
   * Ensure default tab when opened
   */
  useEffect(() => {
    if (isOpen && !activeTab) {
      updateLayout({ leftTab: 'explorer' });
    }
  }, [isOpen, activeTab, updateLayout]);

  /**
   * Toggle sidebar tab
   */
  const toggleTab = useCallback(
    (tabKey) => {
      const isSame = tabKey === activeTab;

      updateLayout({
        leftTab: tabKey,
        isLeftTabOpen: isSame ? !isOpen : true,
      });
    },
    [activeTab, isOpen, updateLayout]
  );

  const activeTabData = useMemo(
    () => sidebarMenuData.find((tab) => tab.key === activeTab),
    [activeTab]
  );

  const ActiveComponent = activeTabData?.component;

  const activeContent =
    isOpen && activeTabData && ActiveComponent ? (
      <Flex flexDir="column" w="100%" overflow="auto">
        <Text fontSize="xs" fontWeight="bold" mb={2}>
          {activeTabData.label}
        </Text>
        <Flex className={suhufScrollbarClassName} overflow="auto" pr={1}>
          <ActiveComponent />
        </Flex>
      </Flex>
    ) : null;

  return (
    <Flex h="100%">
      {/* Icon bar */}
      <Flex
        w="40px"
        bg={bgColor}
        pt={5}
        pb={2}
        borderRight="1px solid"
        borderColor={border.default}
        zIndex={1}
      >
        <VStack
          className={suhufScrollbarClassName}
          gap={5}
          align="center"
          w="100%"
          overflow="auto"
        >
          {sidebarMenuData.map(({ key, label, icon: Icon }) => (
            <Tooltip
              key={key}
              variant="inverted"
              content={label}
              positioning={{
                placement: 'right',
              }}
            >
              <Flex
                color={
                  activeTab === key && isOpen ? iconActiveColor : iconColor
                }
                _hover={{ color: iconActiveColor }}
                cursor="pointer"
                onClick={() => toggleTab(key)}
              >
                <Icon size="20px" />
              </Flex>
            </Tooltip>
          ))}
        </VStack>
      </Flex>

      {/* Sidebar content */}
      <Flex
        w={width}
        bg={bgColor}
        py={5}
        borderRight="1px solid"
        borderColor={border.default}
        transition="margin-left 0.3s ease-in-out"
        marginLeft={isOpen ? '0' : `-${width}`}
        h="100%"
      >
        <VStack gap={5} align="flex-start" w="100%" pl={2} h="100%">
          {activeContent}
        </VStack>
      </Flex>
    </Flex>
  );
};

import { Box, chakra, Flex, VStack } from '@chakra-ui/react';
import { type ReactNode } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { suhufActiveAccent, suhufSidebarHover } from '../../suhufIdentity';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { workspaceSidebarRailWidth } from '../workspace/workspaceAppearance';
import { sidebarMenuData } from './sidebarMenuData';

export type WorkspaceSidebarSection = (typeof sidebarMenuData)[number]['key'];

export function WorkspaceSidebarRail({
  openSection,
  selectedSection,
  onSelect,
  playback,
}: {
  openSection?: WorkspaceSidebarSection;
  selectedSection?: WorkspaceSidebarSection;
  onSelect: (key: WorkspaceSidebarSection) => void;
  playback?: ReactNode;
}) {
  const { border, surface, icon } = useSemanticColors();

  return (
    <Flex
      as="nav"
      aria-label="Suhuf sidebar"
      w={{
        base: `${workspaceSidebarRailWidth.base}px`,
        sm: `${workspaceSidebarRailWidth.sm}px`,
      }}
      flexShrink={0}
      bg={surface.base}
      pt={{ base: '10px', sm: 1 }}
      pb={2}
      borderRight="1px solid"
      borderColor={border.default}
      zIndex={1}
    >
      <VStack
        className={suhufScrollbarClassName}
        gap={0}
        align="center"
        w="100%"
        overflow="auto"
      >
        {sidebarMenuData.map(({ key, label, icon: Icon }) => {
          const isOpen = openSection === key;
          const isSelected = selectedSection === key;
          const background = isOpen ? icon.hover : undefined;

          return (
            <Tooltip
              key={key}
              variant="inverted"
              closeDelay={0}
              content={label}
              positioning={{ placement: 'right' }}
            >
              <chakra.button
                type="button"
                aria-label={label}
                aria-pressed={isOpen}
                data-current-section={isSelected ? '' : undefined}
                display="grid"
                placeItems="center"
                w="100%"
                h={{ base: '40px', sm: '46px' }}
                flexShrink={0}
                borderInlineStart="2px solid"
                borderInlineEnd="2px solid transparent"
                borderInlineStartColor={{
                  base: 'transparent',
                  sm: isOpen ? suhufActiveAccent : 'transparent',
                }}
                color={isSelected ? icon.active : icon.default}
                _hover={{
                  color: icon.active,
                  '& > span': { bg: background ?? suhufSidebarHover },
                }}
                focusVisibleRing="inside"
                cursor="pointer"
                onClick={() => onSelect(key)}
              >
                <Box
                  as="span"
                  aria-hidden="true"
                  display="grid"
                  placeItems="center"
                  boxSize={{ base: '32px', sm: '38px' }}
                  borderRadius="sm"
                  bg={background}
                  css={{
                    '& > svg': {
                      width: { base: '20px', sm: '25px' },
                      height: { base: '20px', sm: '25px' },
                    },
                  }}
                >
                  <Icon size="20px" />
                </Box>
              </chakra.button>
            </Tooltip>
          );
        })}
        {playback && (
          <>
            <Box
              w="50%"
              borderTopWidth="1px"
              borderColor={border.default}
              my="1"
              flexShrink={0}
            />
            {playback}
          </>
        )}
      </VStack>
    </Flex>
  );
}

import { chakra, Flex, VStack } from '@chakra-ui/react';

import { Tooltip } from '@muminbook/web/ui/tooltip';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { sidebarMenuData } from '../sidebar/sidebarMenuData';
import { WorkspaceSidebarHeading } from '../sidebar/WorkspaceSidebarHeading';
import { SidebarBookIcon } from '../icons/SidebarBookIcon';
import { sidebarForPanel } from '../../workspaceTabs';
import { useSuhufSidebar } from '../../hooks/useSuhufSidebar';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { useId, useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufActiveAccent, suhufSidebarHover } from '../../suhufIdentity';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { workspaceDividerSize, workspaceFrame } from './workspaceAppearance';

export const WorkspaceSidebar = ({
  workspaceWidth,
  paneMinimum,
}: {
  workspaceWidth: number;
  paneMinimum: number;
}) => {
  const { activeTab, isOpen, toggleTab } = useSuhufSidebar();
  const { border, surface, icon } = useSemanticColors();
  const { layout, panels, updateLayout } = useSuhufWorkspaceContext();
  const [draft, setDraft] = useState<number>();
  const sidebarId = useId();

  const iconActiveColor = icon.active;
  const iconColor = icon.default;
  const bgColor = surface.base;

  const mobile = useSafeBreakpointValue({ base: true, sm: false }) ?? false;
  const railWidth = mobile ? 40 : 48;
  const maxWidth = workspaceWidth
    ? Math.max(
        96,
        Math.min(
          480,
          Math.floor(workspaceWidth * (mobile ? 0.65 : 0.58)) -
            railWidth -
            workspaceDividerSize,
          Math.floor(
            workspaceWidth - railWidth - workspaceDividerSize - paneMinimum
          )
        )
      )
    : 480;
  const width = Math.max(
    96,
    Math.min(maxWidth, draft ?? layout.sidebarWidth ?? 150)
  );

  const ActiveComponent = activeTab.component;
  const ActiveIcon = activeTab.icon;
  const selectedRailKey = isOpen
    ? activeTab.key
    : sidebarForPanel(panels.find(({ active }) => active));

  const activeContent = isOpen ? (
    <Flex
      as="section"
      aria-label={`${activeTab.label} sidebar`}
      flexDir="column"
      w="100%"
      h="100%"
      minH={0}
    >
      <WorkspaceSidebarHeading
        title={activeTab.label}
        icon={
          activeTab.key === 'library' ? (
            <SidebarBookIcon dimensions="13px" />
          ) : (
            <ActiveIcon size="13px" />
          )
        }
      />
      <ScrollFade
        flex="1"
        viewportProps={{
          className: suhufScrollbarClassName,
          overflowX: activeTab.key === 'files' ? 'auto' : 'hidden',
          overscrollBehaviorY: 'contain',
          pe: 1,
        }}
      >
        <ActiveComponent />
      </ScrollFade>
    </Flex>
  ) : null;

  return (
    <Flex h="100%" minW={0} maxW={{ base: '65%', sm: '58%' }} flexShrink={0}>
      {/* Icon bar */}
      <Flex
        as="nav"
        aria-label="Suhuf sidebar"
        w={{ base: '40px', sm: '48px' }}
        flexShrink={0}
        bg={bgColor}
        pt={{ base: 5, sm: 1 }}
        pb={2}
        borderRight="1px solid"
        borderColor={border.default}
        zIndex={1}
      >
        <VStack
          className={suhufScrollbarClassName}
          gap={{ base: 5, sm: 0 }}
          align="center"
          w="100%"
          overflow="auto"
        >
          {sidebarMenuData.map(({ key, label, icon: Icon }) => (
            <Tooltip
              key={key}
              variant="inverted"
              closeDelay={0}
              content={label}
              positioning={{
                placement: 'right',
              }}
            >
              <chakra.button
                type="button"
                aria-label={label}
                aria-pressed={activeTab.key === key && isOpen}
                data-current-section={selectedRailKey === key ? '' : undefined}
                display="grid"
                placeItems="center"
                w="100%"
                minH={{ base: '20px', sm: '46px' }}
                borderInlineStart="2px solid"
                borderInlineEnd="2px solid transparent"
                borderInlineStartColor={{
                  base: 'transparent',
                  sm:
                    activeTab.key === key && isOpen
                      ? suhufActiveAccent
                      : 'transparent',
                }}
                color={selectedRailKey === key ? iconActiveColor : iconColor}
                bg={activeTab.key === key && isOpen ? icon.hover : undefined}
                _hover={{
                  color: iconActiveColor,
                  bg:
                    activeTab.key === key && isOpen
                      ? icon.hover
                      : suhufSidebarHover,
                }}
                css={{
                  '& > svg': {
                    width: { base: '20px', sm: '25px' },
                    height: { base: '20px', sm: '25px' },
                  },
                }}
                cursor="pointer"
                onClick={() => toggleTab(key)}
              >
                <Icon size="20px" />
              </chakra.button>
            </Tooltip>
          ))}
        </VStack>
      </Flex>

      {/* Sidebar content */}
      {isOpen && (
        <>
          <Flex
            id={sidebarId}
            w={`${width}px`}
            minW={0}
            bg={bgColor}
            py={2}
            h="100%"
            {...workspaceFrame}
            borderColor={surface.gutter}
            borderInlineStartWidth={0}
            borderStartStartRadius={0}
            borderEndStartRadius={0}
          >
            <VStack align="flex-start" w="100%" px={1.5} h="100%">
              {activeContent}
            </VStack>
          </Flex>
          <WorkspaceResizeHandle
            label="Resize sidebar"
            controls={sidebarId}
            vertical
            pixels
            value={width}
            min={96}
            max={maxWidth}
            onPreview={setDraft}
            onCommit={(sidebarWidth) => updateLayout({ sidebarWidth })}
          />
        </>
      )}
    </Flex>
  );
};

import { Flex, VStack } from '@chakra-ui/react';

import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { WorkspaceSidebarHeading } from '../sidebar/WorkspaceSidebarHeading';
import { WorkspaceSidebarRail } from '../sidebar/WorkspaceSidebarRail';
import { SidebarBookIcon } from '../icons/SidebarBookIcon';
import { sidebarForPanel } from '../../workspaceTabs';
import { useSuhufSidebar } from '../../hooks/useSuhufSidebar';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { useId } from 'react';
import { useSuhufRecitationPlayer } from '../../SuhufRecitationContext';
import { SuhufRecitationRail } from '../sidebar/SuhufRecitationRail';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { recitableQuranSource } from '../../recitationSource';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import {
  workspaceFrame,
  workspaceInlineGap,
  workspaceSidebarRailWidth,
} from './workspaceAppearance';

export const WorkspaceSidebar = ({
  workspaceWidth,
  paneMinimum,
}: {
  workspaceWidth: number;
  paneMinimum: number;
}) => {
  const { activeTab, isOpen, toggleTab } = useSuhufSidebar();
  const { surface } = useSemanticColors();
  const { layout, panels, updateLayout } = useSuhufWorkspaceContext();
  const player = useSuhufRecitationPlayer();
  const hasRecitableBook = panels.some(({ tabs }) =>
    tabs?.some(
      ({ fileType, source }) =>
        fileType === 'reading' && source === recitableQuranSource
    )
  );
  const playback = player && hasRecitableBook && <SuhufRecitationRail />;
  const sidebarId = useId();

  const bgColor = surface.base;

  const mobile = useSafeBreakpointValue({ base: true, sm: false }) ?? false;
  const railWidth = mobile
    ? workspaceSidebarRailWidth.base
    : workspaceSidebarRailWidth.sm;
  const maxWidth = workspaceWidth
    ? Math.max(
        96,
        Math.min(
          480,
          Math.floor(workspaceWidth * (mobile ? 0.65 : 0.58)) -
            railWidth -
            workspaceInlineGap,
          Math.floor(
            workspaceWidth - railWidth - workspaceInlineGap - paneMinimum
          )
        )
      )
    : 480;
  const width = Math.max(96, Math.min(maxWidth, layout.sidebarWidth ?? 150));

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
    <Flex
      h="100%"
      minW={0}
      maxW={{ base: '65%', sm: '58%' }}
      flexShrink={0}
      me={isOpen ? undefined : `${workspaceInlineGap}px`}
    >
      <WorkspaceSidebarRail
        openSection={isOpen ? activeTab.key : undefined}
        selectedSection={selectedRailKey}
        onSelect={toggleTab}
        playback={playback}
      />

      {/* Sidebar content */}
      {isOpen && (
        <>
          <Flex
            id={sidebarId}
            w={`var(--suhuf-resize-preview, ${width}px)`}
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
            gutter={workspaceInlineGap}
            value={width}
            min={96}
            max={maxWidth}
            onCommit={(sidebarWidth) => updateLayout({ sidebarWidth })}
          />
        </>
      )}
    </Flex>
  );
};

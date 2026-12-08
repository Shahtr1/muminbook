import { Flex } from '@chakra-ui/react';
import { useColorMode } from '@/app/platform/ColorMode';
import Split from 'react-split';
import { WorkspaceSplitView } from './WorkspaceSplitView';
import { WorkspaceSidebar } from '@/features/suhuf/components/workspace/WorkspaceSidebar';
import { BottomPanelWithHeader } from '@/features/suhuf/components/workspace/BottomPanelWithHeader';
import { BottomPanelHeader } from '@/features/suhuf/components/workspace/BottomPanelHeader';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const WorkspaceLayout = ({ readings }) => {
  const { colorMode } = useColorMode();

  const { layout } = useSuhufWorkspaceContext();

  const isBottomOpen = layout?.isBottomTabOpen;

  const sizes = isBottomOpen ? [75, 25] : [100];

  return (
    <Flex h="100%" w="100%" pos="relative" zIndex={1}>
      <WorkspaceSidebar />

      {/* Main Content Area */}
      <Flex
        className={suhufScrollbarClassName}
        flex="1"
        display="flex"
        flexDirection="column"
        overflow="auto"
      >
        <Split
          key={`with-bottom-open-${isBottomOpen}`}
          direction="vertical"
          sizes={sizes}
          minSize={isBottomOpen ? [200, 100] : [200]}
          gutterSize={3}
          className={`${suhufScrollbarClassName} ${colorMode === 'dark' ? 'gutter-dark' : 'gutter-light'}`}
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
          }}
        >
          {/* Main Panel */}
          <Flex
            className={suhufScrollbarClassName}
            overflowY="auto"
            position="relative"
          >
            <WorkspaceSplitView />
          </Flex>

          {isBottomOpen ? (
            <BottomPanelWithHeader readings={readings} />
          ) : (
            <div />
          )}
        </Split>
        {/* TODO: A workaround for now, to toggle SuhufBottomPanel Body, fix it, when pro people will work on this */}
        {!isBottomOpen && <BottomPanelHeader readings={readings} />}
      </Flex>
    </Flex>
  );
};

import { Flex } from '@chakra-ui/react';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import Split from 'react-split';
import { WorkspaceSplitView } from './WorkspaceSplitView';
import { PersonalFileTabs } from './PersonalFileTabs';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import { BottomPanelWithHeader } from './BottomPanelWithHeader';
import { BottomPanelHeader } from './BottomPanelHeader';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { suhufColors } from '../../suhufColors';

export const WorkspaceLayout = ({ readings }) => {
  const { colorMode } = useColorMode();

  const { layout } = useSuhufWorkspaceContext();

  const isBottomOpen = layout?.isBottomTabOpen;

  const mainPanel = (
    <Flex
      className={suhufScrollbarClassName}
      flex={isBottomOpen ? undefined : '1'}
      minH={0}
      overflowY="auto"
      position="relative"
    >
      <PersonalFileTabs>
        <WorkspaceSplitView />
      </PersonalFileTabs>
    </Flex>
  );

  return (
    <Flex flex="1" minH={0} w="100%" pos="relative" zIndex={1}>
      <WorkspaceSidebar />

      {/* Main Content Area */}
      <Flex flex="1" minW={0} minH={0} flexDirection="column">
        {isBottomOpen ? (
          <Split
            direction="vertical"
            sizes={[75, 25]}
            minSize={[200, 100]}
            gutterSize={3}
            style={{
              backgroundColor: suhufColors.gutter[colorMode],
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {mainPanel}
            <BottomPanelWithHeader readings={readings} />
          </Split>
        ) : (
          <>
            {mainPanel}
            <BottomPanelHeader hasBorder readings={readings} />
          </>
        )}
      </Flex>
    </Flex>
  );
};

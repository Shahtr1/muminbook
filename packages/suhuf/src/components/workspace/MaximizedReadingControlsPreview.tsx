import { Box, Button, Flex } from '@chakra-ui/react';
import { SidebarLeftSVG } from '@muminbook/web/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarBottomSVG } from '@muminbook/web/ui/icons/sidebar/SidebarBottomSVG';
import { SplitHorizontalSVG } from '@muminbook/web/ui/icons/sidebar/SplitHorizontalSVG';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useState } from 'react';
import { LuMaximize } from 'react-icons/lu';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { MaximizedReadingControls } from './MaximizedReadingControls';
import { WorkspaceAction } from './WorkspaceAction';
import { ReadingToolbarsToggle } from './ReadingToolbarsToggle';
import { WorkspaceLayoutToggle } from './WorkspaceLayoutToggle';

export function MaximizedReadingControlsPreview() {
  const [maximized, setMaximized] = useState(true);
  const [split, setSplit] = useState(true);
  const [toolbars, setToolbars] = useState(true);
  const [sidebar, setSidebar] = useState(true);
  const [bottomPanel, setBottomPanel] = useState(false);
  const [showPlayback, setShowPlayback] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(0);
  const splitControl = (
    <WorkspaceLayoutToggle
      label="Toggle split"
      icon={SplitHorizontalSVG}
      pressed={split}
      inWindowHeader={!maximized}
      onToggle={() => setSplit((open) => !open)}
    />
  );

  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Box position="relative" minH="40px">
        {maximized ? (
          <MaximizedReadingControls
            title="Study notes"
            playback={
              showPlayback
                ? {
                    status: playing ? 'playing' : 'paused',
                    toggle: () => setPlaying((active) => !active),
                    previous: recording ? () => setRecording(0) : undefined,
                    next: recording ? undefined : () => setRecording(1),
                    elapsed: recording ? '0:00' : '2:14',
                  }
                : undefined
            }
            onRestore={() => {
              setToolbars(true);
              setMaximized(false);
            }}
            toolbarsControl={
              <ReadingToolbarsToggle
                visible={toolbars}
                onToggle={() => setToolbars((visible) => !visible)}
              />
            }
            splitControl={splitControl}
          />
        ) : (
          <Flex gap={1} align="center">
            <WorkspaceLayoutToggle
              label="Toggle sidebar"
              icon={SidebarLeftSVG}
              pressed={sidebar}
              onToggle={() => setSidebar((open) => !open)}
            />
            <WorkspaceLayoutToggle
              label="Toggle bottom panel"
              icon={SidebarBottomSVG}
              pressed={bottomPanel}
              onToggle={() => setBottomPanel((open) => !open)}
            />
            {splitControl}
            <WorkspaceAction
              label="Maximize example"
              icon={LuMaximize}
              onClick={() => setMaximized(true)}
            />
          </Flex>
        )}
      </Box>
      <Button
        size="xs"
        variant="outline"
        mt="5"
        aria-pressed={showPlayback}
        onClick={() => setShowPlayback((visible) => !visible)}
      >
        Show playback in example
      </Button>
    </WindowAppearanceContext.Provider>
  );
}

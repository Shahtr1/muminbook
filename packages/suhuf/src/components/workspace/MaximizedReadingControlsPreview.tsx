import { Box } from '@chakra-ui/react';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useState } from 'react';
import { LuColumns2, LuMaximize } from 'react-icons/lu';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { MaximizedReadingControls } from './MaximizedReadingControls';
import { WorkspaceAction } from './WorkspaceAction';
import { ReadingToolbarsToggle } from './ReadingToolbarsToggle';

export function MaximizedReadingControlsPreview() {
  const [maximized, setMaximized] = useState(true);
  const [split, setSplit] = useState(true);
  const [toolbars, setToolbars] = useState(true);

  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Box position="relative" minH="40px">
        {maximized ? (
          <MaximizedReadingControls
            title="Study notes"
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
            splitControl={
              <WorkspaceAction
                label="Toggle split"
                icon={LuColumns2}
                aria-pressed={split}
                onClick={() => setSplit((open) => !open)}
              />
            }
          />
        ) : (
          <WorkspaceAction
            label="Maximize example"
            icon={LuMaximize}
            onClick={() => setMaximized(true)}
          />
        )}
      </Box>
    </WindowAppearanceContext.Provider>
  );
}

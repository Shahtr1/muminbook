import type {
  WindowTab,
  WindowTabPlaybackSource,
  WindowTabPlaybackState,
} from '@/app/windows/types';
import { WindowTabBar } from '@/app/windows/WindowTabBar';
import { WindowCloseConfirmation } from '@/app/windows/WindowCloseConfirmation';
import { WindowNavbar } from '@/app/navigation/WindowNavbar';
import {
  sadaIdentity,
  sadaTabAppearance,
  sadaWindowAppearance,
} from '@muminbook/sada';
import {
  suhufIdentity,
  suhufTabAppearance,
  suhufWindowAppearance,
} from '@muminbook/suhuf';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { ConnectionReadingToolsMenuPreview } from '@muminbook/suhuf/studio';
import { Box, Button, Text } from '@chakra-ui/react';
import { createContext, useContext, useState } from 'react';

const sampleWindows = [
  { id: 'reading', title: 'Reading notes', app: 'Suhuf' },
  { id: 'reference', title: 'Study references', app: 'Suhuf' },
  { id: 'sada', title: sadaIdentity.name, app: 'Sada' },
] as const;

const apps = {
  Suhuf: {
    identity: suhufIdentity,
    window: suhufWindowAppearance,
    tabs: suhufTabAppearance,
  },
  Sada: {
    identity: sadaIdentity,
    window: sadaWindowAppearance,
    tabs: sadaTabAppearance,
  },
};

type SampleWindow = { id: string; title: string; app: keyof typeof apps };

const SamplePlayback = createContext<WindowTabPlaybackState | undefined>(
  undefined
);
const SamplePlaybackSource: WindowTabPlaybackSource = ({ children }) => {
  const playback = useContext(SamplePlayback);
  return children(playback);
};

export function WindowTabBarPreview() {
  const [windows, setWindows] = useState<SampleWindow[]>([...sampleWindows]);
  const [activeId, setActiveId] = useState<string | undefined>(
    sampleWindows[0].id
  );
  const [sampleAction, setSampleAction] = useState('');
  const [pendingCloseId, setPendingCloseId] = useState<string>();
  const [sadaPlaying, setSadaPlaying] = useState(false);

  function close(id: string) {
    const remaining = windows.filter((window) => window.id !== id);
    setWindows(remaining);
    if (id === activeId) setActiveId(undefined);
  }

  const activeWindow = windows.find((window) => window.id === activeId);
  const foreground = activeWindow && apps[activeWindow.app];
  const tabs: WindowTab[] = windows.map((window) => ({
    ...window,
    identity: apps[window.app].identity,
    local: window.app === 'Sada',
    audioPlaying: window.app === 'Sada' && sadaPlaying,
    audio:
      window.app === 'Sada'
        ? { sessionId: window.id, Source: SamplePlaybackSource }
        : undefined,
    path: '',
    ...(window.app === 'Suhuf' && {
      rename: (title: string) => {
        setWindows((current) =>
          current.map((item) =>
            item.id === window.id ? { ...item, title } : item
          )
        );
      },
    }),
    delete: () => close(window.id),
  }));
  tabs.push({
    id: 'opening-sample',
    title: 'Opening a sample window',
    identity: foreground?.identity ?? suhufIdentity,
    path: '',
    pending: 'opening',
    rename: () => {},
    delete: () => {},
  });

  return (
    <WindowAppearanceContext.Provider value={foreground?.window}>
      <Box as="section" aria-label="Window shell preview" minW={0}>
        {activeWindow && (
          <WindowNavbar
            title={activeWindow.title}
            contentRef={null}
            onMinimize={() => setActiveId(undefined)}
            onClose={() => setPendingCloseId(activeWindow.id)}
            onSampleAction={setSampleAction}
          />
        )}
        <Box h="window-tab-bar-height" minW={0}>
          <SamplePlayback.Provider
            value={{
              title: 'Al-Fatihah',
              detail: 'Mishary Rashid Alafasy',
              status: sadaPlaying ? 'playing' : 'paused',
              toggle: () => setSadaPlaying((playing) => !playing),
            }}
          >
            <WindowTabBar
              label="Sample window tab bar"
              tabs={tabs}
              closeConfirmationOpen={Boolean(pendingCloseId)}
              tabAppearance={{
                ...foreground?.tabs,
                showDeleteOnActiveTab: activeWindow?.app === 'Suhuf',
              }}
              accent={foreground?.identity.accent}
              activeWindowId={activeId}
              endActions={
                activeWindow?.app === 'Suhuf' && (
                  <ConnectionReadingToolsMenuPreview />
                )
              }
              onOpen={(tab) => setActiveId(tab.id)}
              onClose={setPendingCloseId}
            />
          </SamplePlayback.Provider>
        </Box>
        {windows.some((window) => window.app === 'Sada') && (
          <Button
            mt="2"
            size="xs"
            variant="outline"
            aria-pressed={sadaPlaying}
            onClick={() => setSadaPlaying((playing) => !playing)}
          >
            Simulate Sada playback
          </Button>
        )}
        <WindowCloseConfirmation
          tab={tabs.find((tab) => tab.id === pendingCloseId)}
          onCancel={() => setPendingCloseId(undefined)}
          onConfirm={close}
        />
        {sampleAction && <Text role="status">Selected {sampleAction}</Text>}
      </Box>
    </WindowAppearanceContext.Provider>
  );
}

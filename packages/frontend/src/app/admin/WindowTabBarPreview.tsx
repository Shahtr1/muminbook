import type { WindowTab } from '@/app/windows/types';
import { WindowTabBar } from '@/app/windows/WindowTabBar';
import { suhufIdentity } from '@muminbook/suhuf';
import { Box } from '@chakra-ui/react';
import { useState } from 'react';

const sampleWindows = [
  { id: 'reading', title: 'Reading notes' },
  { id: 'reference', title: 'Study references' },
];

export function WindowTabBarPreview() {
  const [windows, setWindows] = useState(sampleWindows);
  const [activeId, setActiveId] = useState<string | undefined>(
    sampleWindows[0].id
  );

  function close(id: string) {
    const remaining = windows.filter((window) => window.id !== id);
    setWindows(remaining);
    if (id === activeId) setActiveId(undefined);
  }

  const tabs: WindowTab[] = windows.map((window) => ({
    ...window,
    identity: suhufIdentity,
    path: '',
    rename: (title) => {
      setWindows((current) =>
        current.map((item) =>
          item.id === window.id ? { ...item, title } : item
        )
      );
    },
    delete: () => close(window.id),
  }));
  tabs.push({
    id: 'opening-sample',
    title: 'Opening a sample window',
    identity: suhufIdentity,
    path: '',
    pending: 'opening',
    rename: () => {},
    delete: () => {},
  });

  return (
    <Box h="window-tab-bar-height" minW={0}>
      <WindowTabBar
        label="Sample window tab bar"
        tabs={tabs}
        tabAppearance={{ showDeleteOnActiveTab: true }}
        activeWindowId={activeId}
        onOpen={(tab) => setActiveId(tab.id)}
        onClose={close}
      />
    </Box>
  );
}

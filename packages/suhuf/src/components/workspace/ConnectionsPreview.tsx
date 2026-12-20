import { Flex, Tabs } from '@chakra-ui/react';
import { useState } from 'react';
import type { FileTreeFolderContentsProps } from '@muminbook/web/ui/file-tree/FileTree';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { connectionId, defaultConnectionTabs } from '../../connections';
import { ConnectionSourcesPopover } from './ConnectionSourcesPopover';
import { ConnectionsPrompt } from './ConnectionReader';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import {
  ConnectionBookIcon,
  ConnectionFileIcon,
} from '../icons/ConnectionIcons';

const books = [
  { uuid: 'sahih', label: 'Saheeh International', order: 1 },
  { uuid: 'ibn-kathir', label: 'Ibn Kathir — Abridged', order: 2 },
] as BookCatalogEntry[];
function SampleFiles({ children }: FileTreeFolderContentsProps) {
  return children({
    resources: [
      {
        _id: '123456789012345678901234',
        name: 'Study notes',
        type: 'file',
        path: 'my-files',
        fileFormat: 'document',
        pinned: false,
        deleted: false,
        createdAt: '',
        updatedAt: '',
      },
    ],
  });
}
export function ConnectionsPreview() {
  const [sources, setSources] = useState(() =>
    defaultConnectionTabs(books, [])
  );
  const [selected, setSelected] = useState('book:sahih');
  const tabBar = useWorkspaceTabBar();
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Tabs.Root
        value={selected}
        onValueChange={({ value }) => setSelected(value)}
        variant="plain"
        size="sm"
        w="full"
        h="200px"
        display="flex"
        flexDirection="column"
      >
        <Flex css={tabBar} minW="0">
          <WorkspaceTabStrip
            tabs={sources.map((tab) => ({
              value: connectionId(tab),
              label: tab.name,
              icon:
                tab.kind === 'book' ? (
                  <ConnectionBookIcon />
                ) : (
                  <ConnectionFileIcon />
                ),
            }))}
            selected={selected}
            label="Sample Connections tabs"
            overflowLabel="More sample Connections tabs"
            onSelect={setSelected}
          />
          <ConnectionSourcesPopover
            tabs={sources}
            books={books}
            FolderContents={SampleFiles}
            onApply={(tabs) => {
              setSources(tabs);
              setSelected(tabs[0] ? connectionId(tabs[0]) : '');
            }}
          />
        </Flex>
        <ConnectionsPrompt>
          {sources.length
            ? 'Select a passage to see its connections.'
            : 'Add sources to Connections.'}
        </ConnectionsPrompt>
      </Tabs.Root>
    </WindowAppearanceContext.Provider>
  );
}

import {
  Button,
  Flex,
  Popover,
  Portal,
  Stack,
  Tabs,
  Text,
} from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { PassageConnectionsContent } from './PassageConnectionsPopover';
import { useId, useRef, useState } from 'react';
import { createNameSearch, type DocumentNode } from '@muminbook/core';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufWindowAppearance } from '../../suhufIdentity';
import {
  connectionId,
  defaultConnectionTabs,
} from '../../connections/connections';
import { ConnectionSourcesPopover } from './ConnectionSourcesPopover';
import { CitationDocumentChooser } from './CitationDocumentChooser';
import { BottomPanelToggle } from './BottomPanelToggle';
import { ConnectionsPrompt } from './ConnectionReader';
import { DocumentReadOnlyContent } from './DocumentReadOnlyContent';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { DocumentBacklinksMenu } from './DocumentBacklinks';
import {
  ConnectionBookIcon,
  ConnectionFileIcon,
} from '../icons/ConnectionIcons';

const books = [
  { uuid: 'sahih', label: 'Saheeh International', order: 1 },
  { uuid: 'ibn-kathir', label: 'Ibn Kathir — Abridged', order: 2 },
] as BookCatalogEntry[];
const sampleDocument: DocumentNode = {
  type: 'doc',
  content: [
    'Compare the translations of this ayah.',
    'Read the tafsir for context.',
    'Bring remaining questions to the next study session.',
  ].map((text, index) => ({
    type: 'paragraph',
    attrs: { id: `00000000-0000-4000-8000-00000000000${index + 1}` },
    content: [{ type: 'text', text }],
  })),
};

async function searchSampleFiles(query: string) {
  const matches = createNameSearch(query).matches('Study notes')
    ? [
        {
          _id: '123456789012345678901234',
          name: 'Study notes',
          type: 'file' as const,
          fileFormat: 'document' as const,
          path: 'my-files/Study notes',
        },
      ]
    : [];
  return { matches, hasMore: false };
}
function ConnectionsExample() {
  const [sources, setSources] = useState(() =>
    defaultConnectionTabs(books, [])
  );
  const [selected, setSelected] = useState('book:sahih');
  const [expanded, setExpanded] = useState(true);
  const contentId = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const tabBar = useWorkspaceTabBar();
  return (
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
          searchFiles={searchSampleFiles}
          onApply={(tabs) => {
            setSources(tabs);
            setSelected(tabs[0] ? connectionId(tabs[0]) : '');
          }}
        />
        <BottomPanelToggle
          expanded={expanded}
          controls={contentId}
          onToggle={() => setExpanded(!expanded)}
        />
      </Flex>
      <Flex
        id={contentId}
        display={expanded ? 'flex' : 'none'}
        flex="1"
        minH="0"
      >
        {sources.some(
          (tab) => tab.kind === 'file' && connectionId(tab) === selected
        ) ? (
          <DocumentReadOnlyContent
            content={sampleDocument}
            reader={{
              viewport,
              targetBlockId: '00000000-0000-4000-8000-000000000001',
            }}
          />
        ) : (
          <ConnectionsPrompt>
            {sources.length
              ? 'Select a passage to see its connections.'
              : 'Add sources to Connections.'}
          </ConnectionsPrompt>
        )}
      </Flex>
    </Tabs.Root>
  );
}

export function ConnectionsPreview() {
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <ConnectionsExample />
    </WindowAppearanceContext.Provider>
  );
}

export function DocumentBacklinksPreview() {
  const [opened, setOpened] = useState('');
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Stack minH="200px" w="full" gap="3">
        <DocumentBacklinksMenu
          fileId="sample-document-backlinks"
          loadBacklinks={async () => [
            {
              id: '123456789012345678901234',
              name: 'Study notes',
              blockId: '00000000-0000-4000-8000-000000000001',
            },
          ]}
          onOpen={(sources) => setOpened(sources[0].name)}
        />
        <Text fontSize="sm" role="status">
          {opened
            ? `Opened ${opened} at its citing line.`
            : 'Open Links in the work pane to find the note that refers here.'}
        </Text>
      </Stack>
    </WindowAppearanceContext.Provider>
  );
}

export function PassageConnectionsPreview() {
  const [open, setOpen] = useState(false);
  const [destination, setDestination] = useState('');
  const [addingCitation, setAddingCitation] = useState(false);
  const [quoting, setQuoting] = useState(false);
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Stack>
        <Popover.Root open={open} onOpenChange={({ open }) => setOpen(open)}>
          <Popover.Trigger asChild>
            <Button size="sm">Select a sample passage</Button>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <XPopoverContent
                aria-label="Sample passage connections"
                w="min(340px, calc(100vw - 24px))"
                showArrow
              >
                <PassageConnectionsContent
                  books={books}
                  backlinks={[
                    {
                      id: 'study-notes',
                      name: 'Study notes',
                      blockId: 'sample',
                      excerpt: 'Compare the translations of this ayah.',
                    },
                    {
                      id: 'study-notes',
                      name: 'Study notes',
                      blockId: 'sample-2',
                      excerpt: 'Read the tafsir for context.',
                    },
                  ]}
                  onBacklink={(matches) => {
                    setDestination(matches[0]?.name ?? 'Study notes');
                    setOpen(false);
                  }}
                  addCitation={() => {
                    setOpen(false);
                    setQuoting(false);
                    setAddingCitation(true);
                  }}
                  addQuotation={() => {
                    setOpen(false);
                    setQuoting(true);
                    setAddingCitation(true);
                  }}
                  play={() => {
                    setDestination('Sample recitation selected');
                    setOpen(false);
                  }}
                  onApply={(sources) => {
                    setDestination(sources.map(({ name }) => name).join(', '));
                    setOpen(false);
                  }}
                  onCancel={() => setOpen(false)}
                />
              </XPopoverContent>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
        {addingCitation && (
          <CitationDocumentChooser
            title={
              quoting ? 'Insert quotation into Document' : 'Add to Document'
            }
            label="Saheeh International · 1:1"
            openDocuments={[]}
            searchFiles={searchSampleFiles}
            createDocument={async (name) => ({
              _id: 'sample-document',
              name,
              type: 'file',
              fileFormat: 'document',
            })}
            onChoose={async ({ name }) =>
              setDestination(
                quoting
                  ? `Sample quotation inserted into ${name}`
                  : `Sample citation added to ${name}`
              )
            }
            onClose={() => setAddingCitation(false)}
          />
        )}
        <Text role="status" fontSize="sm">
          {destination || 'Choose connections from the sample passage.'}
        </Text>
      </Stack>
    </WindowAppearanceContext.Provider>
  );
}

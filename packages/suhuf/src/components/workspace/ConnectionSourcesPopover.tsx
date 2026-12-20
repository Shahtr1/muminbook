import {
  Box,
  Button,
  chakra,
  Checkbox,
  Flex,
  Input,
  Popover,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { useResources } from '@muminbook/web/files/hooks/useResources';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import {
  createContext,
  useContext,
  useId,
  useState,
  type ComponentType,
} from 'react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { LuPlus } from 'react-icons/lu';
import {
  connectionId,
  eligibleConnectionBooks,
  maxConnectionTabs,
} from '../../connections';
import type { ConnectionSource } from '../../types';
import { suhufFileTreeAppearance } from '../../suhufIdentity';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';

const SourceSearchContext = createContext('');

function DocumentFolders({ path, children }: FileTreeFolderContentsProps) {
  const result = useResources(path);
  const query = useContext(SourceSearchContext).toLowerCase();
  return children({
    ...result,
    resources: result.resources.filter(
      (item) =>
        item.type === 'folder' ||
        (item.fileFormat === 'document' &&
          item.name.toLowerCase().includes(query))
    ),
  });
}

export function ConnectionSourcesPopover({
  tabs,
  books,
  onApply,
  FolderContents = DocumentFolders,
}: {
  tabs: ConnectionSource[];
  books: BookCatalogEntry[];
  onApply: (tabs: ConnectionSource[]) => void;
  FolderContents?: ComponentType<FileTreeFolderContentsProps>;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(tabs);
  const [query, setQuery] = useState('');
  const input = useWindowInputAppearance();
  const styles = useWorkspaceActionStyles();
  const triggerId = useId();
  function toggle(tab: ConnectionSource) {
    setDraft((current) =>
      current.some((item) => connectionId(item) === connectionId(tab))
        ? current.filter((item) => connectionId(item) !== connectionId(tab))
        : [...current, tab]
    );
  }
  const candidates = [
    ...tabs.filter((tab) => tab.kind === 'book'),
    ...eligibleConnectionBooks(books).map((book): ConnectionSource => ({
      kind: 'book',
      source: book.uuid,
      name: book.label,
    })),
  ];
  const choices = candidates
    .filter(
      (tab, index) =>
        candidates.findIndex(
          (item) => connectionId(item) === connectionId(tab)
        ) === index
    )
    .filter((tab) => tab.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <Popover.Root
      ids={{ trigger: triggerId }}
      open={open}
      onOpenChange={({ open }) => {
        setOpen(open);
        if (open) {
          setDraft(tabs);
          setQuery('');
        }
      }}
      positioning={{ placement: 'top-end' }}
    >
      <Tooltip ids={{ trigger: triggerId }} content="Add sources">
        <Popover.Trigger asChild>
          <chakra.button type="button" aria-label="Add sources" css={styles}>
            <LuPlus size={20} aria-hidden="true" />
          </chakra.button>
        </Popover.Trigger>
      </Tooltip>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label="Connections sources"
            w="min(340px, calc(100vw - 24px))"
            showArrow
          >
            <Popover.Body>
              <Stack gap="3">
                <Input
                  {...input}
                  aria-label="Search sources"
                  placeholder="Search sources"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <Box maxH="45dvh" overflowY="auto">
                  <Stack gap="2">
                    <Text fontWeight="semibold" fontSize="sm">
                      Books
                    </Text>
                    {choices.map((tab) => (
                      <Checkbox.Root
                        key={connectionId(tab)}
                        checked={draft.some(
                          (item) => connectionId(item) === connectionId(tab)
                        )}
                        onCheckedChange={() => toggle(tab)}
                      >
                        <Checkbox.HiddenInput />
                        <Checkbox.Control>
                          <Checkbox.Indicator />
                        </Checkbox.Control>
                        <Checkbox.Label>{tab.name}</Checkbox.Label>
                      </Checkbox.Root>
                    ))}
                    <Text fontWeight="semibold" fontSize="sm">
                      My Files
                    </Text>
                    {draft
                      .filter(
                        (tab) =>
                          tab.kind === 'file' &&
                          tab.name.toLowerCase().includes(query.toLowerCase())
                      )
                      .map((tab) => (
                        <Checkbox.Root
                          key={connectionId(tab)}
                          checked
                          onCheckedChange={() => toggle(tab)}
                        >
                          <Checkbox.HiddenInput />
                          <Checkbox.Control>
                            <Checkbox.Indicator />
                          </Checkbox.Control>
                          <Checkbox.Label>{tab.name}</Checkbox.Label>
                        </Checkbox.Root>
                      ))}
                    <SourceSearchContext.Provider value={query}>
                      <FileTree
                        rootPath="my-files"
                        rootLabel="My Files"
                        appearance={suhufFileTreeAppearance}
                        FolderContents={FolderContents}
                        onSelectFile={(file) => {
                          setDraft((current) =>
                            current.some(
                              (tab) =>
                                tab.kind === 'file' && tab.source === file._id
                            )
                              ? current
                              : [
                                  ...current,
                                  {
                                    kind: 'file',
                                    source: file._id,
                                    name: file.name,
                                  },
                                ]
                          );
                        }}
                      />
                    </SourceSearchContext.Provider>
                  </Stack>
                </Box>
                <Text role="status" fontSize="xs">
                  {draft.length} of {maxConnectionTabs} sources selected
                </Text>
                <Flex gap="2" justify="end">
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="xs"
                    disabled={draft.length > maxConnectionTabs}
                    onClick={() => {
                      setOpen(false);
                      onApply(draft);
                    }}
                  >
                    Apply sources
                  </Button>
                </Flex>
              </Stack>
            </Popover.Body>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

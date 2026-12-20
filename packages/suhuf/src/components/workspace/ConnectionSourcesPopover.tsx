import {
  Box,
  Button,
  chakra,
  Checkbox,
  Flex,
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
import { XSearch } from '@muminbook/web/ui/XSearch';
import type {
  ResourceSummary,
  searchPersonalResources,
} from '@muminbook/web/files/resources';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { useId, useState, type ComponentType } from 'react';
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
import { PersonalFileSearchResults } from '../sidebar/PersonalFileSearchResults';

function DocumentFolders({ path, children }: FileTreeFolderContentsProps) {
  const result = useResources(path);
  return children({
    ...result,
    resources: result.resources.filter(
      (item) => item.type === 'folder' || item.fileFormat === 'document'
    ),
  });
}

export function ConnectionSourcesPopover({
  tabs,
  books,
  onApply,
  FolderContents = DocumentFolders,
  searchFiles,
}: {
  tabs: ConnectionSource[];
  books: BookCatalogEntry[];
  onApply: (tabs: ConnectionSource[]) => void;
  FolderContents?: ComponentType<FileTreeFolderContentsProps>;
  searchFiles?: typeof searchPersonalResources;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(tabs);
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState<{ path: string; name: string }>();
  const styles = useWorkspaceActionStyles();
  const triggerId = useId();
  const term = query.trim().toLowerCase();

  function addFile(file: ResourceSummary) {
    const item: ConnectionSource = {
      kind: 'file',
      source: file._id,
      name: file.name,
    };
    setDraft((current) =>
      current.some((tab) => connectionId(tab) === connectionId(item))
        ? current
        : [...current, item]
    );
  }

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
    .filter((tab) => tab.name.toLowerCase().includes(term));
  return (
    <Popover.Root
      ids={{ trigger: triggerId }}
      open={open}
      lazyMount
      unmountOnExit
      onOpenChange={({ open }) => {
        setOpen(open);
        if (open) {
          setDraft(tabs);
          setQuery('');
          setFolder(undefined);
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
                <XSearch
                  inputAriaLabel="Search sources"
                  placeholder="Search sources"
                  value={query}
                  onChange={setQuery}
                  showIcon={false}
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
                          tab.name.toLowerCase().includes(term)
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
                    {term ? (
                      <PersonalFileSearchResults
                        query={query}
                        search={searchFiles}
                        onChoose={(item) => {
                          if (item.type === 'file') addFile(item);
                          else {
                            setFolder({
                              name: item.name,
                              path: item.path
                                .split('/')
                                .map(encodeURIComponent)
                                .join('/'),
                            });
                            setQuery('');
                          }
                        }}
                      />
                    ) : (
                      <>
                        {folder && (
                          <Button
                            size="xs"
                            variant="ghost"
                            alignSelf="start"
                            onClick={() => setFolder(undefined)}
                          >
                            Back to My Files
                          </Button>
                        )}
                        <FileTree
                          rootPath={folder?.path}
                          rootLabel={folder?.name}
                          revealPath={folder?.path}
                          appearance={suhufFileTreeAppearance}
                          FolderContents={FolderContents}
                          onSelectFile={addFile}
                        />
                      </>
                    )}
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

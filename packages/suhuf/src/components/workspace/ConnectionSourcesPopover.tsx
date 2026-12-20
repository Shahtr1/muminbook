import { createNameSearch } from '@muminbook/core';
import { Button, chakra, Popover, Portal } from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { useResources } from '@muminbook/web/files/hooks/useResources';
import type {
  ResourceSummary,
  searchPersonalResources,
} from '@muminbook/web/files/resources';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { useId, useState, type ComponentType } from 'react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { LuPlus } from 'react-icons/lu';
import { ConnectionPicker, ConnectionPickerOption } from './ConnectionPicker';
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
  const term = query.trim();
  const search = createNameSearch(term);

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
  const choices = search.filter(
    candidates.filter(
      (tab, index) =>
        candidates.findIndex(
          (item) => connectionId(item) === connectionId(tab)
        ) === index
    ),
    (tab) => [tab.name]
  );
  const selectedFiles = search.filter(
    draft.filter((tab) => tab.kind === 'file'),
    (tab) => [tab.name]
  );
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
            <ConnectionPicker
              searchLabel="Search sources"
              query={query}
              onSearch={setQuery}
              books={
                choices.length
                  ? choices.map((tab) => (
                      <ConnectionPickerOption
                        key={connectionId(tab)}
                        name={tab.name}
                        checked={draft.some(
                          (item) => connectionId(item) === connectionId(tab)
                        )}
                        onToggle={() => toggle(tab)}
                      />
                    ))
                  : undefined
              }
              files={
                <>
                  {selectedFiles.map((tab) => (
                    <ConnectionPickerOption
                      key={connectionId(tab)}
                      name={tab.name}
                      checked
                      onToggle={() => toggle(tab)}
                    />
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
                </>
              }
              emptyMessage="No sources found."
              status={`${draft.length} of ${maxConnectionTabs} sources selected`}
              actionLabel="Apply sources"
              actionDisabled={draft.length > maxConnectionTabs}
              onCancel={() => setOpen(false)}
              onApply={() => {
                setOpen(false);
                onApply(draft);
              }}
            />
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

import { Button, chakra, Stack, Text } from '@chakra-ui/react';
import {
  createResource,
  type ResourceSummary,
  type searchPersonalResources,
} from '@muminbook/web/files/resources';
import {
  FileTree,
  type FileTreeFolderContentsProps,
} from '@muminbook/web/ui/file-tree/FileTree';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { suhufFileTreeAppearance } from '../../suhufIdentity';
import { ConnectionFileIcon } from '../icons/ConnectionIcons';
import { DocumentFolderContents } from '../sidebar/DocumentFolderContents';
import { PersonalFileDialog } from '../sidebar/PersonalFileDialog';
import { PersonalFileSearchResults } from '../sidebar/PersonalFileSearchResults';

const rootFolder = { path: 'my-files', name: 'My Files' };

function createDocumentInFolder(name: string, path: string) {
  return createResource({ name, path, type: 'file', fileFormat: 'document' });
}

export function CitationDocumentChooser({
  label,
  openDocuments,
  onChoose,
  onClose,
  FolderContents = DocumentFolderContents,
  searchFiles,
  createDocument = createDocumentInFolder,
}: {
  label: string;
  openDocuments: ResourceSummary[];
  onChoose: (file: ResourceSummary, signal: AbortSignal) => Promise<void>;
  onClose: () => void;
  FolderContents?: ComponentType<FileTreeFolderContentsProps>;
  searchFiles?: typeof searchPersonalResources;
  createDocument?: (name: string, path: string) => Promise<ResourceSummary>;
}) {
  const [folder, setFolder] = useState(rootFolder);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<ResourceSummary>();
  const request = useRef<AbortController | undefined>(undefined);
  const client = useQueryClient();
  useEffect(() => () => request.current?.abort(), []);

  function browse(path: string, name: string) {
    setFolder({ path, name });
    setQuery('');
  }

  async function submit(
    getFile: (signal: AbortSignal) => Promise<ResourceSummary>
  ) {
    if (request.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setPending(true);
    setError(undefined);
    try {
      const file = await getFile(signal);
      signal.throwIfAborted();
      await onChoose(file, signal);
      if (!signal.aborted) onClose();
    } catch (failure) {
      if (!signal.aborted)
        setError(
          failure instanceof Error
            ? failure.message
            : 'Couldn’t open the Document. Try again.'
        );
    } finally {
      request.current = undefined;
      if (!signal.aborted) setPending(false);
    }
  }

  function choose(file: ResourceSummary) {
    void submit(async () => file);
  }

  if (creating) {
    return (
      <PersonalFileDialog
        operation={{ action: 'file', parentPath: folder.path }}
        pending={pending}
        error={error}
        onClose={() => {
          setCreating(false);
          setError(undefined);
        }}
        onSubmit={(name) =>
          void submit(async (signal) => {
            const file = await createDocument(name, folder.path);
            void client.invalidateQueries({ queryKey: ['resources'] });
            void client.invalidateQueries({ queryKey: ['overview'] });
            void client.invalidateQueries({ queryKey: ['isMyFilesEmpty'] });
            signal.throwIfAborted();
            setCreated(file);
            setCreating(false);
            return file;
          })
        }
      />
    );
  }

  return (
    <XModal
      isOpen
      title="Add to Document"
      onClose={pending ? undefined : onClose}
    >
      <Stack gap="3" maxH="65dvh" w="full" minW="0">
        <Text fontSize="sm">{label}</Text>
        {pending && (
          <Text role="status" fontSize="sm">
            Opening Document…
          </Text>
        )}
        {error && (
          <Text role="alert" fontSize="sm" color="fg.error">
            {error}
          </Text>
        )}
        <chakra.fieldset
          disabled={pending}
          display="flex"
          flexDirection="column"
          gap="3"
          minH="0"
          border="0"
          m="0"
          p="0"
        >
          <XSearch
            inputAriaLabel="Search My Files"
            placeholder="Search My Files"
            value={query}
            onChange={setQuery}
          />
          <Stack gap="2" minH="0" overflowY="auto">
            {created && (
              <Button
                size="sm"
                variant="ghost"
                justifyContent="start"
                onClick={() => choose(created)}
              >
                Open {created.name}
              </Button>
            )}
            {!query.trim() && openDocuments.length > 0 && (
              <>
                <Text fontSize="sm" fontWeight="semibold">
                  Open Documents
                </Text>
                {openDocuments.map((file) => (
                  <Button
                    key={file._id}
                    size="sm"
                    variant="ghost"
                    justifyContent="start"
                    onClick={() => choose(file)}
                  >
                    <ConnectionFileIcon aria-hidden="true" />
                    <Text truncate>{file.name}</Text>
                  </Button>
                ))}
              </>
            )}
            {query.trim() ? (
              <PersonalFileSearchResults
                documentsOnly
                query={query}
                search={searchFiles}
                onChoose={(item) => {
                  if (item.type === 'file') choose(item);
                  else
                    browse(
                      item.path.split('/').map(encodeURIComponent).join('/'),
                      item.name
                    );
                }}
              />
            ) : (
              <>
                <Text fontSize="sm" fontWeight="semibold">
                  {folder.name}
                </Text>
                {folder.path !== rootFolder.path && (
                  <Button
                    size="xs"
                    variant="ghost"
                    alignSelf="start"
                    onClick={() => browse(rootFolder.path, rootFolder.name)}
                  >
                    Back to My Files
                  </Button>
                )}
                <FileTree
                  showRoot={false}
                  rootPath={folder.path}
                  revealPath={folder.path}
                  appearance={suhufFileTreeAppearance}
                  FolderContents={FolderContents}
                  onSelectFolderEntry={(entry, parentPath) =>
                    browse(
                      `${parentPath}/${encodeURIComponent(entry.name)}`,
                      entry.name
                    )
                  }
                  onSelectFile={choose}
                />
              </>
            )}
          </Stack>
          <Button
            size="sm"
            alignSelf="start"
            onClick={() => {
              setError(undefined);
              setCreating(true);
            }}
          >
            New Document in {folder.name}
          </Button>
        </chakra.fieldset>
      </Stack>
    </XModal>
  );
}

import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import {
  copyResource,
  createResource,
  fileDetailsQueryKey,
  invalidateFileAvailability,
  moveResource,
  moveToTrash,
  renameResource,
  togglePin,
} from '@muminbook/web/files/resources';
import { useResources } from '@muminbook/web/files/hooks/useResources';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import { suhufFileTreeAppearance } from '../../suhufIdentity';
import { usePersonalFileDetails } from '../../hooks/usePersonalFileDetails';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import {
  PersonalFileDialog,
  type PersonalFileOperation,
} from './PersonalFileDialog';
import {
  PersonalFilesHeading,
  type PersonalFilesAction,
} from './PersonalFilesHeading';
import { PersonalFileSearchResults } from './PersonalFileSearchResults';
import { runAfterInterruption } from '@muminbook/web/navigation/interruptionGuard';

const rootPath = 'my-files';

async function executeOperation({
  operation,
  value,
}: {
  operation: PersonalFileOperation;
  value: string;
}) {
  if (!('item' in operation)) {
    const created = await createResource({
      name: value,
      type: operation.action,
      path: operation.parentPath,
      ...(operation.action === 'file' && { fileFormat: 'document' }),
    });
    return { created };
  }
  const id = operation.item._id;
  switch (operation.action) {
    case 'rename':
      await renameResource({ id, name: value });
      break;
    case 'copy':
      return {
        copied: (await copyResource({ id, destinationPath: value }))
          .copiedResource,
      };
    case 'move':
      await moveResource({ id, destinationPath: value });
      break;
    case 'trash':
      await moveToTrash(id);
      break;
    case 'pin':
      await togglePin(id);
      break;
  }
}

export function PersonalFilesSidebar() {
  const {
    activePersonalFileId,
    openPersonalFile,
    renamePersonalFile,
    fileTreeFolders,
    setFileTreeFolderExpanded,
  } = useSuhufWorkspaceContext();
  const queryClient = useQueryClient();
  const toast = useXToast();
  type Selection = { id: string; parentPath: string } | null;
  const [treeSelection, setTreeSelection] = useState<{
    item: Selection;
    activeFileId?: string;
  }>();
  const selection =
    treeSelection?.activeFileId === activePersonalFileId
      ? treeSelection?.item
      : undefined;
  function setSelection(item: Selection) {
    setTreeSelection({ item, activeFileId: activePersonalFileId });
  }
  const [dialog, setDialog] = useState<PersonalFileOperation>();
  const [search, setSearch] = useState<string>();
  const [browsedFolder, setBrowsedFolder] = useState<{
    path: string;
    name: string;
  }>();
  const { data } = usePersonalFileDetails(activePersonalFileId);
  const folderPath = data?.path
    ?.split('/')
    .slice(0, -1)
    .map(encodeURIComponent)
    .join('/');
  // A changed work-pane file takes precedence over the previous tree selection.
  const currentSelection =
    selection === undefined && activePersonalFileId && folderPath
      ? { id: activePersonalFileId, parentPath: folderPath }
      : selection;
  const { resources } = useResources(currentSelection?.parentPath ?? null);
  const selected = resources.find(({ _id }) => _id === currentSelection?.id);
  const selectedFolderPath =
    selected?.type === 'folder' && currentSelection
      ? `${currentSelection.parentPath}/${encodeURIComponent(selected.name)}`
      : undefined;
  const highlightedFileId =
    activePersonalFileId ??
    (selected?.type === 'file' ? selected._id : undefined);

  const mutation = useMutation({
    mutationFn: executeOperation,
    onSuccess: async (result, { operation, value }) => {
      const { action, parentPath } = operation;
      if (result?.created) {
        if ('folderId' in operation && operation.folderId)
          setFileTreeFolderExpanded(operation.folderId, true);
        setSelection({ id: result.created._id, parentPath });
        if (action === 'file') openPersonalFile(result.created);
      } else if (result?.copied?.type === 'file') {
        const copy = result.copied;
        setSelection({ id: copy._id, parentPath: value });
        openPersonalFile(copy, () =>
          toast.success('File copied. Close a tab to open the copy.')
        );
      } else if ('item' in operation) {
        if (action === 'move')
          setSelection({ id: operation.item._id, parentPath: value });
        if (action === 'trash') setSelection(null);
        if (action === 'rename' && operation.item.type === 'file') {
          const name = value.replace(/\s+/g, ' ');
          renamePersonalFile(operation.item._id, name);
        }
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['resources'] }),
        queryClient.invalidateQueries({ queryKey: ['overview'] }),
        action === 'file' || action === 'folder' || action === 'trash'
          ? queryClient.invalidateQueries({ queryKey: ['isMyFilesEmpty'] })
          : undefined,
        action === 'rename' || action === 'move' || action === 'trash'
          ? queryClient.invalidateQueries({ queryKey: fileDetailsQueryKey })
          : undefined,
        ...(action === 'trash'
          ? [
              invalidateFileAvailability(queryClient),
              queryClient.invalidateQueries({ queryKey: ['trash'] }),
              queryClient.invalidateQueries({ queryKey: ['isTrashEmpty'] }),
            ]
          : []),
      ]);
      setDialog(undefined);
    },
    onError: (error, { operation }) => {
      if (operation.action === 'pin') toast.error(error);
    },
  });

  function chooseAction(action: PersonalFilesAction) {
    if (action === 'refresh') {
      void queryClient
        .invalidateQueries(
          { queryKey: ['resources'] },
          { cancelRefetch: false, throwOnError: true }
        )
        .catch(toast.error);
      return;
    }
    if (mutation.isPending) return;
    mutation.reset();
    if (action === 'file' || action === 'folder') {
      setDialog({
        action,
        parentPath:
          selectedFolderPath ??
          (selected ? currentSelection?.parentPath : undefined) ??
          rootPath,
        folderId: selectedFolderPath ? selected?._id : undefined,
      });
    } else if (selected && currentSelection) {
      const operation = {
        action,
        item: selected,
        parentPath: currentSelection.parentPath,
      };
      if (action === 'pin') mutation.mutate({ operation, value: '' });
      else setDialog(operation);
    }
  }

  return (
    <>
      <PersonalFilesHeading
        selected={selected}
        onSelectRoot={() => {
          setSelection(null);
          setBrowsedFolder(undefined);
        }}
        onAction={(action) =>
          action === 'trash' || action === 'copy' || action === 'file'
            ? runAfterInterruption(() => chooseAction(action))
            : chooseAction(action)
        }
        searchValue={search}
        onSearchChange={setSearch}
      />
      <ScrollFade
        flex="1"
        viewportProps={{
          className: suhufScrollbarClassName,
          overflowX: 'auto',
          overscrollBehaviorY: 'contain',
          pe: 1,
        }}
        contentProps={{
          minH: 'full',
          onClick: (event) => {
            if (event.target === event.currentTarget) setSelection(null);
          },
        }}
      >
        {search?.trim() ? (
          <PersonalFileSearchResults
            query={search}
            onChoose={(item) => {
              const segments = item.path.split('/').map(encodeURIComponent);
              setSelection({
                id: item._id,
                parentPath: segments.slice(0, -1).join('/'),
              });
              if (item.type === 'folder') {
                setBrowsedFolder({ path: segments.join('/'), name: item.name });
              } else {
                setBrowsedFolder(undefined);
                openPersonalFile(item);
              }
              setSearch(undefined);
            }}
          />
        ) : (
          <FileTree
            rootPath={browsedFolder?.path}
            rootLabel={browsedFolder?.name}
            showRoot={Boolean(browsedFolder)}
            FolderContents={ResourceFolderContents}
            appearance={suhufFileTreeAppearance}
            activePath={selectedFolderPath}
            activeFileId={highlightedFileId}
            folderExpansion={{
              states: fileTreeFolders,
              onChange: setFileTreeFolderExpanded,
            }}
            revealPath={
              selected?.type === 'file'
                ? currentSelection?.parentPath
                : (browsedFolder?.path ?? folderPath ?? rootPath)
            }
            onSelectFolderEntry={(folder, parentPath) =>
              setSelection({ id: folder._id, parentPath })
            }
            onSelectFile={(file, parentPath) => {
              setSelection({ id: file._id, parentPath });
              openPersonalFile(file);
            }}
          />
        )}
      </ScrollFade>
      {dialog && (
        <PersonalFileDialog
          operation={dialog}
          pending={mutation.isPending}
          error={
            mutation.isError
              ? mutation.error?.message ||
                'Couldn’t complete the action. Try again.'
              : undefined
          }
          onClose={() => setDialog(undefined)}
          onSubmit={(value) => mutation.mutate({ operation: dialog, value })}
        />
      )}
    </>
  );
}

import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import {
  copyResource,
  createResource,
  moveResource,
  moveToTrash,
  renameResource,
  togglePin,
} from '@muminbook/web/files/resources';
import { useResources } from '@muminbook/web/files/hooks/useResources';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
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
      type: operation.action === 'folder' ? 'folder' : 'file',
      path: operation.parentPath,
      ...(operation.action === 'document' && { fileFormat: 'document' }),
    });
    return { created };
  }
  const id = operation.item._id;
  switch (operation.action) {
    case 'rename':
      await renameResource({ id, name: value });
      break;
    case 'copy':
      await copyResource({ id, destinationPath: value });
      break;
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
  const [selection, setSelection] = useState<{
    id: string;
    parentPath: string;
  } | null>();
  const [dialog, setDialog] = useState<PersonalFileOperation>();
  const { resources } = useResources(selection?.parentPath ?? null);
  const selected = resources.find(({ _id }) => _id === selection?.id);
  const selectedFolderPath =
    selected?.type === 'folder' && selection
      ? `${selection.parentPath}/${encodeURIComponent(selected.name)}`
      : undefined;
  // Show the open file until the reader explicitly selects a tree item or the root.
  const highlightedFileId =
    selection === undefined
      ? activePersonalFileId
      : selected?.type === 'file'
        ? selected._id
        : undefined;
  const { data } = usePersonalFileDetails(activePersonalFileId);
  const folderPath = data?.path
    ?.split('/')
    .slice(0, -1)
    .map(encodeURIComponent)
    .join('/');

  const mutation = useMutation({
    mutationFn: executeOperation,
    onSuccess: async (result, { operation, value }) => {
      const { action, parentPath } = operation;
      if (result?.created) {
        if ('folderId' in operation && operation.folderId)
          setFileTreeFolderExpanded(operation.folderId, true);
        setSelection({ id: result.created._id, parentPath });
        if (action === 'document') openPersonalFile(result.created);
      } else if ('item' in operation) {
        if (action === 'move' || action === 'trash') setSelection(null);
        if (action === 'rename' && operation.item.type === 'file') {
          const name = value.replace(/\s+/g, ' ');
          renamePersonalFile(
            operation.item._id,
            operation.item.fileFormat === 'document' ? name : `${name}.txt`
          );
        }
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['resources'] }),
        queryClient.invalidateQueries({ queryKey: ['overview'] }),
        action === 'document' ||
        action === 'file' ||
        action === 'folder' ||
        action === 'trash'
          ? queryClient.invalidateQueries({ queryKey: ['isMyFilesEmpty'] })
          : undefined,
        action === 'rename' || action === 'move' || action === 'trash'
          ? queryClient.invalidateQueries({ queryKey: ['resource-file'] })
          : undefined,
        ...(action === 'trash'
          ? [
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
    if (action === 'document' || action === 'file' || action === 'folder') {
      setDialog({
        action,
        parentPath:
          selectedFolderPath ??
          (selected ? selection?.parentPath : undefined) ??
          rootPath,
        folderId: selectedFolderPath ? selected?._id : undefined,
      });
    } else if (selected && selection) {
      const operation = {
        action,
        item: selected,
        parentPath: selection.parentPath,
      };
      if (action === 'pin') mutation.mutate({ operation, value: '' });
      else setDialog(operation);
    }
  }

  return (
    <>
      <PersonalFilesHeading
        selected={selected}
        onSelectRoot={() => setSelection(null)}
        onAction={chooseAction}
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
        <FileTree
          showRoot={false}
          FolderContents={ResourceFolderContents}
          appearance={suhufFileTreeAppearance}
          activePath={selectedFolderPath}
          activeFileId={highlightedFileId}
          folderExpansion={{
            states: fileTreeFolders,
            onChange: setFileTreeFolderExpanded,
          }}
          revealPath={folderPath ?? rootPath}
          onSelectFolderEntry={(folder, parentPath) =>
            setSelection({ id: folder._id, parentPath })
          }
          onSelectFile={(file, parentPath) => {
            setSelection({ id: file._id, parentPath });
            openPersonalFile(file);
          }}
        />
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

import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import { suhufFileTreeAppearance } from '../../suhufIdentity';
import { usePersonalFileDetails } from '../../hooks/usePersonalFileDetails';

export function PersonalFilesSidebar() {
  const {
    activePersonalFileId,
    openPersonalFile,
    fileTreeFolders,
    setFileTreeFolderExpanded,
  } = useSuhufWorkspaceContext();
  const { data } = usePersonalFileDetails(activePersonalFileId);
  const folderPath = data?.path
    ?.split('/')
    .slice(0, -1)
    .map(encodeURIComponent)
    .join('/');

  return (
    <FileTree
      showRoot={false}
      FolderContents={ResourceFolderContents}
      appearance={suhufFileTreeAppearance}
      activeFileId={activePersonalFileId}
      folderExpansion={{
        states: fileTreeFolders,
        onChange: setFileTreeFolderExpanded,
      }}
      revealPath={folderPath}
      onSelectFile={openPersonalFile}
    />
  );
}

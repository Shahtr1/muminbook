import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import { suhufFileTreeAppearance } from '../../suhufIdentity';

export function PersonalFilesSidebar() {
  const { activePersonalFileId, openPersonalFile } = useSuhufWorkspaceContext();

  return (
    <FileTree
      showRoot={false}
      FolderContents={ResourceFolderContents}
      appearance={suhufFileTreeAppearance}
      activeFileId={activePersonalFileId}
      onSelectFile={openPersonalFile}
    />
  );
}

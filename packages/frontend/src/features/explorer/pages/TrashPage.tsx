import { getLibraryResourcePath } from '@/features/explorer/getLibraryResourcePath';
import { useLocation } from 'react-router-dom';
import { useTrashResource } from '@/features/explorer/hooks/trash/useTrashResource';
import { FolderView } from './FolderView';

export function TrashPage() {
  const { pathname, state } = useLocation();
  const folderPath = getLibraryResourcePath(pathname);
  const { resources, isPending, isError } = useTrashResource(
    folderPath,
    state?.originalPath
  );

  return (
    <FolderView
      folderPath={folderPath}
      resources={resources}
      isPending={isPending}
      isError={isError}
      isTrashView
    />
  );
}

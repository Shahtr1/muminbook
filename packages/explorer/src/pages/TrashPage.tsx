import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { useLocation } from 'react-router-dom';
import { useTrashResource } from '../hooks/trash/useTrashResource';
import { FolderView } from './FolderView';

export function TrashPage() {
  const { getResourcePath } = useExplorerRoutes();
  const { pathname, state } = useLocation();
  const folderPath = getResourcePath(pathname);
  const { resources, isPending, isError, refetch } = useTrashResource(
    folderPath,
    state?.originalPath
  );

  return (
    <FolderView
      folderPath={folderPath}
      resources={resources}
      isPending={isPending}
      isError={isError}
      onRefresh={refetch}
      isTrashView
    />
  );
}

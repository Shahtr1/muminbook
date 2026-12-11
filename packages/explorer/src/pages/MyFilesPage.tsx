import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { useLocation } from 'react-router-dom';
import { useResources } from '@muminbook/web/files/hooks/useResources';
import { FolderView } from './FolderView';

export function MyFilesPage() {
  const { getResourcePath } = useExplorerRoutes();
  const { pathname } = useLocation();
  const folderPath = getResourcePath(pathname);
  const { resources, isPending, isError, refetch } = useResources(folderPath);

  return (
    <FolderView
      folderPath={folderPath}
      resources={resources}
      isPending={isPending}
      isError={isError}
      onRefresh={refetch}
    />
  );
}

import { getLibraryResourcePath } from '@/features/explorer/getLibraryResourcePath';
import { useLocation } from 'react-router-dom';
import { useResources } from '@/features/explorer/hooks/useResources';
import { FolderView } from './FolderView';

export function MyFilesPage() {
  const { pathname } = useLocation();
  const folderPath = getLibraryResourcePath(pathname);
  const { resources, isPending, isError } = useResources(folderPath);

  return (
    <FolderView
      folderPath={folderPath}
      resources={resources}
      isPending={isPending}
      isError={isError}
    />
  );
}

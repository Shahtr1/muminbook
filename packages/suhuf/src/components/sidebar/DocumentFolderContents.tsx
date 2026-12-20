import { useResources } from '@muminbook/web/files/hooks/useResources';
import type { FileTreeFolderContentsProps } from '@muminbook/web/ui/file-tree/FileTree';

export function DocumentFolderContents({
  path,
  children,
}: FileTreeFolderContentsProps) {
  const result = useResources(path);
  return children({
    ...result,
    resources: result.resources.filter(
      (item) => item.type === 'folder' || item.fileFormat === 'document'
    ),
  });
}

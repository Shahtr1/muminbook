import { useResources } from '../../files/hooks/useResources';
import type { FileTreeFolderContentsProps } from './FileTree';

export function ResourceFolderContents({
  path,
  children,
}: FileTreeFolderContentsProps) {
  return children(useResources(path));
}

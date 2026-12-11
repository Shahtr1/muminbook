import { ReadingsTree } from '@muminbook/web/reading/components/ReadingsTree';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';

export const LibrarySidebarContent = () => {
  const { openFile } = useSuhufWorkspaceContext();

  return <ReadingsTree onSelect={openFile} />;
};

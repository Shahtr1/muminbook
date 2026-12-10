import { ReadingsTree } from '@/features/reading/components/ReadingsTree';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';

export const LibrarySidebarContent = () => {
  const { openFile } = useSuhufWorkspaceContext();

  return <ReadingsTree onSelect={openFile} />;
};

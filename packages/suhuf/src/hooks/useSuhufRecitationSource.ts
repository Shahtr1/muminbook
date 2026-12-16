import { useQuery } from '@tanstack/react-query';
import { hasOpenRecitationSource } from '../recitationSource';
import { getWorkspacePanels } from '../workspaceTabs';
import { suhufOptions } from './useSuhuf';

export function useSuhufRecitationSource(workspaceId: string, origin?: string) {
  const { data } = useQuery({
    ...suhufOptions(workspaceId),
    enabled: Boolean(workspaceId && origin),
  });
  return (
    data &&
    hasOpenRecitationSource(
      getWorkspacePanels(data.config),
      workspaceId,
      origin
    )
  );
}

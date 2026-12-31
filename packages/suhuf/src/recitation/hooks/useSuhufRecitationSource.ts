import { useQuery, useQueryClient } from '@tanstack/react-query';
import { hasOpenRecitationSource } from '../recitationSource';
import { getWorkspacePanels } from '../../workspace/workspaceTabs';
import { isSavingWorkspace, suhufOptions } from '../../hooks/useSuhuf';

export function useSuhufRecitationSource(workspaceId: string, origin?: string) {
  const client = useQueryClient();
  const { data } = useQuery({
    ...suhufOptions(workspaceId),
    enabled: Boolean(workspaceId && origin),
    refetchOnMount: () => !isSavingWorkspace(client, workspaceId),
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

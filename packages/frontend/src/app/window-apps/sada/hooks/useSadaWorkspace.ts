import {
  defaultSadaWorkspace,
  type SadaWorkspaceConfig,
  type SadaWorkspace,
  type SadaPlaylist,
} from '@muminbook/sada';
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import useAuth, { AUTH } from '@/features/auth/useAuth';
import type { User } from '@/features/account/types';
import API from '@/lib/api/apiClient';

export function sadaWorkspaceOptions(userId?: string) {
  return queryOptions({
    queryKey: ['sada', 'workspace', userId] as const,
    queryFn: ({ signal }) =>
      API.get<SadaWorkspace>('/windows/sada', { signal }),
    enabled: Boolean(userId),
    retry: false,
    staleTime: Infinity,
    refetchOnReconnect: 'always',
    refetchOnWindowFocus: 'always',
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });
}

export function useSadaWorkspace() {
  const { user } = useAuth({ enabled: false });
  const client = useQueryClient();
  const toast = useXToast();
  const options = sadaWorkspaceOptions(user?._id);
  const workspace = useQuery(options);
  const mutationKey = [...options.queryKey, 'save'];
  const savePlaylist = useMutation({
    mutationFn: ({
      playlist,
      editing,
    }: {
      playlist: SadaPlaylist;
      editing: boolean;
    }) =>
      editing
        ? API.patch<SadaPlaylist>('/windows/sada/playlists', playlist)
        : API.post<SadaPlaylist>('/windows/sada/playlists', playlist),
    onSuccess: async (playlist) => {
      if (client.getQueryData<User>([AUTH])?._id !== user?._id) return;
      await client.cancelQueries(
        { queryKey: options.queryKey, exact: true },
        { revert: false }
      );
      client.setQueryData(
        options.queryKey,
        (current = defaultSadaWorkspace) => ({
          ...current,
          playlists: current.playlists?.some(({ id }) => id === playlist.id)
            ? current.playlists.map((item) =>
                item.id === playlist.id ? playlist : item
              )
            : [...(current.playlists ?? []), playlist],
        })
      );
    },
  });
  const { mutate, mutateAsync } = useMutation({
    mutationKey,
    scope: { id: `sada-window-${user?._id}` },
    mutationFn: (patch: Partial<SadaWorkspaceConfig>) => {
      if (!user || client.getQueryData<User>([AUTH])?._id !== user._id)
        return Promise.resolve(defaultSadaWorkspace);
      return API.patch<SadaWorkspaceConfig>('/windows/sada', patch);
    },
    retry: 1,
    onError: toast.error,
    onSettled: () => {
      if (client.isMutating({ mutationKey, exact: true }) === 1) {
        void client.invalidateQueries({
          queryKey: options.queryKey,
          exact: true,
        });
      }
    },
  });

  function updateCachedWindow(patch: Partial<SadaWorkspaceConfig>) {
    void client.cancelQueries(
      { queryKey: options.queryKey, exact: true },
      { revert: false }
    );
    client.setQueryData<SadaWorkspace>(options.queryKey, (current) => ({
      ...(current ?? defaultSadaWorkspace),
      ...patch,
      ...(patch.open === false && { instanceId: undefined }),
    }));
  }

  function save(patch: Partial<SadaWorkspaceConfig>, onConflict?: () => void) {
    if (!user) return;
    const current =
      client.getQueryData(options.queryKey) ?? defaultSadaWorkspace;
    if (Object.entries(patch).every(([key, value]) => current[key] === value))
      return;
    updateCachedWindow(patch);
    mutate(
      { ...patch, instanceId: current.open ? current.instanceId : undefined },
      {
        onError: (error) => {
          if (
            error &&
            typeof error === 'object' &&
            'status' in error &&
            error.status === 409
          )
            onConflict?.();
        },
      }
    );
  }

  return {
    ...workspace,
    config: workspace.data ?? defaultSadaWorkspace,
    save,
    close: () => {
      if (!user) return;
      const instanceId = client.getQueryData(options.queryKey)?.instanceId;
      updateCachedWindow(defaultSadaWorkspace);
      return mutateAsync({ open: false, instanceId });
    },
    savePlaylist: (playlist: SadaPlaylist, editing: boolean) =>
      savePlaylist.mutateAsync({ playlist, editing }),
  };
}

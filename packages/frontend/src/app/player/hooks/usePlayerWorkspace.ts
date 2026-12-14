import {
  defaultPlayerWorkspace,
  type PlayerWorkspaceConfig,
  type PlayerWorkspace,
  type PlayerPlaylist,
} from '@muminbook/player';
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

export function playerWorkspaceOptions(userId?: string) {
  return queryOptions({
    queryKey: ['player', 'workspace', userId] as const,
    queryFn: ({ signal }) =>
      API.get<PlayerWorkspace>('/windows/player', { signal }),
    enabled: Boolean(userId),
    retry: false,
    staleTime: Infinity,
  });
}

export function usePlayerWorkspace() {
  const { user } = useAuth();
  const client = useQueryClient();
  const toast = useXToast();
  const options = playerWorkspaceOptions(user?._id);
  const workspace = useQuery(options);
  const mutationKey = [...options.queryKey, 'save'];
  const savePlaylist = useMutation({
    mutationFn: ({
      playlist,
      editing,
    }: {
      playlist: PlayerPlaylist;
      editing: boolean;
    }) =>
      editing
        ? API.patch<PlayerPlaylist>('/windows/player/playlists', playlist)
        : API.post<PlayerPlaylist>('/windows/player/playlists', playlist),
    onSuccess: async (playlist) => {
      if (client.getQueryData<User>([AUTH])?._id !== user?._id) return;
      await client.cancelQueries(
        { queryKey: options.queryKey, exact: true },
        { revert: false }
      );
      client.setQueryData(
        options.queryKey,
        (current = defaultPlayerWorkspace) => ({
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
  const { mutate } = useMutation({
    mutationKey,
    scope: { id: `player-window-${user?._id}` },
    mutationFn: (patch: Partial<PlayerWorkspaceConfig>) => {
      if (!user || client.getQueryData<User>([AUTH])?._id !== user._id)
        return Promise.resolve(defaultPlayerWorkspace);
      return API.patch<PlayerWorkspaceConfig>('/windows/player', patch);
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

  function save(patch: Partial<PlayerWorkspaceConfig>) {
    if (!user) return;
    const current =
      client.getQueryData(options.queryKey) ?? defaultPlayerWorkspace;
    if (Object.entries(patch).every(([key, value]) => current[key] === value))
      return;
    void client.cancelQueries(
      { queryKey: options.queryKey, exact: true },
      { revert: false }
    );
    client.setQueryData(options.queryKey, { ...current, ...patch });
    mutate(patch);
  }

  return {
    ...workspace,
    config: workspace.data ?? defaultPlayerWorkspace,
    save,
    savePlaylist: (playlist: PlayerPlaylist, editing: boolean) =>
      savePlaylist.mutateAsync({ playlist, editing }),
  };
}

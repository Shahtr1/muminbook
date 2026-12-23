import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  defaultAppsDashboard,
  type AppsDashboardConfig,
} from '@muminbook/core';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import useAuth, { AUTH } from '@/features/auth/useAuth';
import type { User } from '@/features/account/types';
import API from '@/lib/api/apiClient';

export function useAppsDashboardConfig() {
  const { user } = useAuth({ enabled: false });
  const client = useQueryClient();
  const toast = useXToast();
  const userId = user?._id;
  const mutationKey = ['apps-dashboard', userId, 'save'] as const;
  const config = { ...defaultAppsDashboard, ...user?.appsDashboard };
  const save = useMutation({
    mutationKey,
    scope: { id: `apps-dashboard-${userId}` },
    mutationFn: (patch: Partial<AppsDashboardConfig>) => {
      if (!userId || client.getQueryData<User>([AUTH])?._id !== userId)
        return Promise.resolve(defaultAppsDashboard);
      return API.patch<AppsDashboardConfig>('/user/apps-dashboard', patch);
    },
    onMutate(patch) {
      void client.cancelQueries(
        { queryKey: [AUTH], exact: true },
        { revert: false }
      );
      client.setQueryData<User>([AUTH], (current) =>
        current && current._id === userId
          ? {
              ...current,
              appsDashboard: {
                ...defaultAppsDashboard,
                ...current.appsDashboard,
                ...patch,
              },
            }
          : current
      );
    },
    onSuccess(saved) {
      if (client.isMutating({ mutationKey, exact: true }) !== 1) return;
      client.setQueryData<User>([AUTH], (current) =>
        current && current._id === userId
          ? { ...current, appsDashboard: saved }
          : current
      );
    },
    onError() {
      if (client.getQueryData<User>([AUTH])?._id !== userId) return;
      toast.error({ message: 'Could not save the Apps view. Try again.' });
      if (client.isMutating({ mutationKey, exact: true }) === 1)
        void client.invalidateQueries({ queryKey: [AUTH] });
    },
  });
  function update(patch: Partial<AppsDashboardConfig>) {
    const current = client.getQueryData<User>([AUTH]);
    if (!userId || current?._id !== userId) return;
    const previous = { ...defaultAppsDashboard, ...current.appsDashboard };
    if (
      (patch.view === undefined || patch.view === previous.view) &&
      (patch.sort === undefined || patch.sort === previous.sort)
    )
      return;
    save.mutate(patch);
  }
  return { config, save: update };
}

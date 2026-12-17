import type { WorkspaceWindow } from '@/app/windows/types';
import { generatePath, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { createSuhufMutationKey, useCreateSuhuf } from '@muminbook/suhuf';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { windowsQueryKey } from '@/app/windows/window.service';
import { maxWindowTabs, windowTabLimitMessage } from '@muminbook/core';
import { AUTH } from '@/features/auth/useAuth';
import type { User } from '@/features/account/types';
import { sadaWorkspaceOptions } from '@/app/sada/hooks/useSadaWorkspace';

export const suhufRoute = '/suhuf/:id';

/**
 * Generate a unique title from a base title by appending a counter in parentheses
 * if the baseTitle already exists in openTitles.
 */
const generateUniqueTitle = (
  baseTitle: string,
  openTitles: (string | undefined)[]
) => {
  if (!openTitles || openTitles.length === 0) return baseTitle;

  // Use a Set for faster lookup
  const titlesSet = new Set(openTitles);
  if (!titlesSet.has(baseTitle)) return baseTitle;

  let counter = 1;
  let candidate = `(${counter}) ${baseTitle}`;
  while (titlesSet.has(candidate)) {
    counter += 1;
    candidate = `(${counter}) ${baseTitle}`;
  }

  return candidate;
};

/** Creates a Suhuf with a unique title among open Suhuf windows, then navigates to it. */
export const useOpenSuhuf = (onSuccess?: (suhufId: string) => void) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useXToast();
  const { mutate: createSuhuf } = useCreateSuhuf(
    ({ suhufId, windowId }, request) => {
      if (windowId) {
        queryClient.setQueryData<WorkspaceWindow[]>(
          windowsQueryKey,
          (current = []) =>
            current.some(({ _id }) => _id === windowId)
              ? current
              : [
                  ...current,
                  {
                    _id: windowId,
                    type: 'Suhuf',
                    typeId: { _id: suhufId, title: request?.title },
                  },
                ]
        );
      }
      void queryClient.invalidateQueries({ queryKey: windowsQueryKey });
    }
  );

  return (_opts = {}) => {
    // Read currently open windows from the cache (synchronous)
    const windows =
      queryClient.getQueryData<WorkspaceWindow[]>(windowsQueryKey) || [];
    const user = queryClient.getQueryData<User>([AUTH]);
    const sada = queryClient.getQueryData(
      sadaWorkspaceOptions(user?._id).queryKey
    );
    if (windows.length + Number(Boolean(sada?.open)) >= maxWindowTabs) {
      toast.error({ message: windowTabLimitMessage });
      return;
    }
    const baseTitle = 'Untitled Suhuf';

    // Collect titles of open Suhuf windows that have a title
    const openTitles = windows
      .filter((win) => win.type === 'Suhuf' && win.typeId?.title)
      .map((win) => win.typeId?.title);

    // Compute a non-colliding title
    const newTitle = generateUniqueTitle(baseTitle, openTitles);

    const doCreate = () => {
      if (queryClient.isMutating({ mutationKey: createSuhufMutationKey }))
        return;
      createSuhuf(
        { title: newTitle },
        {
          onSuccess: ({ suhufId }) => {
            navigate(generatePath(suhufRoute, { id: suhufId }));
            if (typeof onSuccess === 'function') onSuccess(suhufId);
          },
          onError: (error) => {
            if (
              error &&
              typeof error === 'object' &&
              'status' in error &&
              error.status === 409
            )
              return;
            toast.errorWithRetry('Failed to create suhuf', () => {
              // re-attempt creation
              doCreate();
            });
          },
        }
      );
    };

    doCreate();
  };
};

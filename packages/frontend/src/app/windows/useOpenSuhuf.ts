import type { WorkspaceWindow } from '@/app/windows/types';
import { generatePath, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateSuhuf } from '@/features/suhuf/hooks/useCreateSuhuf';
import { useXToast } from '@/ui/toast/useXToast';
import { windowsQueryKey } from './window.service';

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

/**
 * Hook: useOpenSuhuf
 * - Returns a function that creates a new "Suhuf" window + entity.
 * - Ensures the new Suhuf title doesn't collide with currently open Suhuf titles.
 * - Navigates to the created suhuf and calls onSuccess(suhufId) if provided.
 *
 * The returned function accepts an optional opts object: { initialFileId, isReading }
 */
export const useOpenSuhuf = (onSuccess?: (suhufId: string) => void) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useXToast();
  const { mutate: createSuhuf } = useCreateSuhuf(() => {
    void queryClient.invalidateQueries({ queryKey: windowsQueryKey });
  });

  return (_opts = {}) => {
    // Read currently open windows from the cache (synchronous)
    const windows =
      queryClient.getQueryData<WorkspaceWindow[]>(windowsQueryKey) || [];
    const baseTitle = 'Untitled Suhuf';

    // Collect titles of open Suhuf windows that have a title
    const openTitles = windows
      .filter((win) => win.type === 'Suhuf' && win.typeId?.title)
      .map((win) => win.typeId?.title);

    // Compute a non-colliding title
    const newTitle = generateUniqueTitle(baseTitle, openTitles);

    const doCreate = () => {
      createSuhuf(
        { title: newTitle },
        {
          onSuccess: ({ suhufId }) => {
            navigate(generatePath(suhufRoute, { id: suhufId }));
            if (typeof onSuccess === 'function') onSuccess(suhufId);
          },
          onError: () => {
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

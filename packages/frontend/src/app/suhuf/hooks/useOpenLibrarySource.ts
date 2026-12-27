import { useEffect, useRef } from 'react';
import { useNavigate, generatePath, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  fileTabId,
  bookTabId,
  getWorkspacePanels,
  getSuhuf,
  openSuhufSource,
  openWorkspaceTab,
  updateSuhufConfig,
} from '@muminbook/suhuf';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { windowsQueryKey } from '@/app/windows/window.service';
import { suhufRoute } from './useOpenSuhuf';
import { AUTH } from '@/features/auth/useAuth';
import type { User } from '@/features/account/types';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';

/** Resolve ownership on the server before changing this device's active view. */
export function useOpenLibrarySource() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const toast = useXToast();
  const pending = useRef(false);
  const location = useLocation();
  const origin = useRef<string | undefined>(location.key);
  useEffect(() => {
    origin.current = location.key;
    return () => {
      origin.current = undefined;
    };
  }, [location.key]);
  return async (
    kind: 'book' | 'file',
    source: string,
    name: string,
    existingSuhufId?: string,
    division?: QuranDivisionSelection,
    ayahUuid?: number
  ): Promise<boolean> => {
    if (pending.current) return false;
    const accountId = client.getQueryData<User>([AUTH])?._id;
    const originKey = origin.current;
    const canContinue = () =>
      Boolean(
        originKey !== undefined &&
        origin.current === originKey &&
        accountId &&
        client.getQueryData<User>([AUTH])?._id === accountId
      );
    if (!canContinue()) return false;
    pending.current = true;
    try {
      const { suhufId, existing } = existingSuhufId
        ? { suhufId: existingSuhufId, existing: true }
        : await openSuhufSource({
            kind,
            source,
            name: name.slice(0, 100),
            ...(division && { division }),
            ...(ayahUuid !== undefined && { ayahUuid }),
          });
      if (!canContinue()) return false;
      let destinationTitle = '';
      if (existing) {
        const workspace = await getSuhuf(suhufId);
        destinationTitle = workspace.title;
        if (!canContinue()) return false;
        const fileType = kind === 'file' ? 'user' : 'reading';
        const selected = getWorkspacePanels(workspace.config)
          .flatMap((panel) => panel.tabs ?? [])
          .find((tab) => tab.fileType === fileType && tab.source === source);
        if (!selected)
          throw new Error(
            `This ${kind} is no longer open in that Suhuf. Choose another workspace or open a new one.`
          );
        const result = openWorkspaceTab(workspace.config, {
          ...selected,
          id:
            selected.id ??
            (kind === 'file' ? fileTabId(source) : bookTabId(source)),
          source,
          name,
          fileType,
        });
        if (!result)
          throw new Error('The source could not be activated. Try again.');
        if (result?.patch) {
          const updated = await updateSuhufConfig(suhufId, {
            ...result.patch,
            tabsRevision: workspace.tabsRevision ?? 0,
          });
          if (!canContinue()) return false;
          client.setQueryData(['suhuf', suhufId], updated);
        } else client.setQueryData(['suhuf', suhufId], workspace);
      }
      await client.invalidateQueries({ queryKey: windowsQueryKey });
      if (!canContinue()) return false;
      navigate(generatePath(suhufRoute, { id: suhufId }));
      if (existing && kind === 'file')
        toast.info(
          'Already open here. Close this file’s tab to open it in another Suhuf.'
        );
      else
        toast.info(
          existing ? `Opened in ${destinationTitle}.` : 'Opened in a new Suhuf.'
        );
      return true;
    } catch (error) {
      if (canContinue()) toast.error(error);
      return false;
    } finally {
      pending.current = false;
    }
  };
}

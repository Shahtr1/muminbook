import {
  maxWindowTabs,
  windowTabLimitMessage,
  type QuranRecordingSet,
} from '@muminbook/core';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getPreviousNonWindowPath } from '../../../navigation/updateNavigationPath';
import { useWindows } from '../../../windows/hooks/useWindows';
import { sadaRoute } from '../sadaPaths';
import { useSadaWorkspace } from './useSadaWorkspace';

export function useSadaWindowRoute(
  reciters: readonly QuranRecordingSet[] | undefined
) {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useXToast();
  const { windows, isPending: windowsPending } = useWindows();
  const { config, isPending, isSuccess, save, savePlaylist } =
    useSadaWorkspace();
  const restoringView = location.state?.restoreSadaView === true;
  const savedView = useRef<'browse' | 'now-playing'>(undefined);
  const params = new URLSearchParams(location.search);
  const requestedReciter = params.get('reciter');
  const appliedReciterLink = useRef<string>(undefined);
  const nowPlaying = params.get('view') === 'now-playing';
  const [listIntent, setListIntent] = useState<{
    locationKey: string;
    open: boolean;
  }>();
  if (listIntent && listIntent.locationKey !== location.key)
    setListIntent(undefined);
  const listOpen =
    listIntent?.locationKey === location.key
      ? listIntent.open
      : params.has('list');
  const atWindowLimit =
    isSuccess && !config.open && windows.length >= maxWindowTabs;

  useEffect(() => {
    if (atWindowLimit) {
      const redirect = window.setTimeout(() => {
        toast.error({ message: windowTabLimitMessage });
        void navigate(getPreviousNonWindowPath(), { replace: true });
      }, 0);
      return () => window.clearTimeout(redirect);
    }
    const view = nowPlaying ? 'now-playing' : 'browse';
    if (
      windowsPending ||
      restoringView ||
      !isSuccess ||
      savedView.current === view
    )
      return;
    const opening = savedView.current === undefined;
    savedView.current = view;
    save({ ...(opening && { open: true }), view }, () => {
      void navigate(getPreviousNonWindowPath(), { replace: true });
    });
  }, [
    atWindowLimit,
    isSuccess,
    navigate,
    nowPlaying,
    restoringView,
    save,
    toast,
    windowsPending,
  ]);

  useEffect(() => {
    if (
      !requestedReciter ||
      windowsPending ||
      !isSuccess ||
      atWindowLimit ||
      !reciters ||
      appliedReciterLink.current === location.key
    )
      return;
    appliedReciterLink.current = location.key;
    const reciter = reciters.find(({ id }) => id === requestedReciter);
    if (reciter)
      save({ category: 'Reciters', reciter: reciter.id, search: '' });
    const next = new URLSearchParams(location.search);
    next.delete('reciter');
    void navigate(
      { pathname: sadaRoute, search: next.toString() },
      { replace: true }
    );
  }, [
    requestedReciter,
    windowsPending,
    isSuccess,
    atWindowLimit,
    reciters,
    location.key,
    location.search,
    navigate,
    save,
  ]);

  function changeOverlay(key: 'view' | 'list', open: boolean) {
    if ((key === 'list' ? listOpen : params.has(key)) === open) return;
    if (key === 'list') setListIntent({ locationKey: location.key, open });
    if (!open && params.has(key) && location.state?.sadaOverlay === key) {
      void navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    if (key === 'view' && !listOpen) next.delete('list');
    if (open) next.set(key, key === 'view' ? 'now-playing' : '1');
    else next.delete(key);
    void navigate(
      { pathname: sadaRoute, search: next.toString() },
      {
        replace: !open,
        state: open ? { sadaOverlay: key } : undefined,
      }
    );
  }

  return {
    config,
    save,
    savePlaylist,
    restoringView,
    nowPlaying,
    listOpen,
    changeOverlay,
    pending: isPending || windowsPending || atWindowLimit,
  };
}

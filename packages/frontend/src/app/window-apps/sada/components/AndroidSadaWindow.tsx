import { SadaDownloadSettings } from '@muminbook/sada';
import { createPortal } from 'react-dom';
import { Navigate, useOutletContext } from 'react-router-dom';
import { useOnline } from '../../../platform/useOnline';
import type { WindowOutletContext } from '../../../windows/types';
import { androidSadaDownloadsPath } from '../sadaPaths';
import { useAndroidSadaDownloads } from '../hooks/useAndroidSadaDownloads';
import { OnlineSadaWindow } from './OnlineSadaWindow';

export function AndroidSadaWindow() {
  const online = useOnline();
  const { downloads } = useAndroidSadaDownloads(online);
  const header = useOutletContext<WindowOutletContext | null>()
    ?.headerEndActionsSlot;
  return online ? (
    <>
      {header &&
        createPortal(<SadaDownloadSettings downloads={downloads} />, header)}
      <OnlineSadaWindow downloads={downloads} />
    </>
  ) : (
    <Navigate to={androidSadaDownloadsPath} replace />
  );
}

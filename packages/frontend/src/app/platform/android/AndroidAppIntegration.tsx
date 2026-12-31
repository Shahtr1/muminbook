import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { AndroidQiblaDialog } from '@/features/dashboard/AndroidQiblaDialog';
import { AndroidQiblaContext } from '@/features/dashboard/hooks/useOpenAndroidQibla';
import {
  androidDownloadStatusKey,
  onAndroidDownloadsCancelled,
} from '../../window-apps/sada/androidDownloads';
import { usePrepareAndroidOfflineBooks } from '../../window-apps/suhuf/hooks/useAndroidOfflineBooks';
import {
  opensQiblaAtLaunch,
  useAndroidWidgetNavigation,
} from './hooks/useAndroidWidgetNavigation';

export function AndroidAppIntegration({ children }: { children: ReactNode }) {
  usePrepareAndroidOfflineBooks();

  const client = useQueryClient();
  useEffect(() => {
    const listener = onAndroidDownloadsCancelled(() => {
      void client.invalidateQueries({ queryKey: androidDownloadStatusKey });
    });
    void listener.catch(() => {});
    return () => {
      void listener.then((handle) => handle.remove()).catch(() => {});
    };
  }, [client]);

  const [qiblaOpen, setQiblaOpen] = useState(opensQiblaAtLaunch);
  const openQibla = () => setQiblaOpen(true);
  useAndroidWidgetNavigation(openQibla);

  return (
    <AndroidQiblaContext.Provider value={openQibla}>
      {children}
      {qiblaOpen && <AndroidQiblaDialog onClose={() => setQiblaOpen(false)} />}
    </AndroidQiblaContext.Provider>
  );
}

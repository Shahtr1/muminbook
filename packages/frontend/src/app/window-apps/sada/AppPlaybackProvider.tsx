import { WindowAudioActivityProvider } from '@muminbook/web/ui/windows/WindowAudioActivityProvider';
import type { ReactNode } from 'react';
import { AccountPlaybackProvider } from './AccountPlaybackProvider';

export function AppPlaybackProvider({ children }: { children: ReactNode }) {
  return (
    <WindowAudioActivityProvider>
      <AccountPlaybackProvider>{children}</AccountPlaybackProvider>
    </WindowAudioActivityProvider>
  );
}

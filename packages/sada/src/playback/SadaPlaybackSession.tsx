import type { ReactNode } from 'react';
import { SadaPlaybackSessionContext } from './SadaPlaybackContext';

export function SadaPlaybackSession({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <SadaPlaybackSessionContext.Provider value={id}>
      {children}
    </SadaPlaybackSessionContext.Provider>
  );
}

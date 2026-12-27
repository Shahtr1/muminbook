import { createContext, useContext } from 'react';

export const AndroidQiblaContext = createContext<() => void>(() => {});

export function useOpenAndroidQibla() {
  return useContext(AndroidQiblaContext);
}

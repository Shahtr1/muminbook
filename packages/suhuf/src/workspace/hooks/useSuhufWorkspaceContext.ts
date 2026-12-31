import { useContext } from 'react';
import { SuhufWorkspaceContext } from '../SuhufWorkspaceContext';

export function useSuhufWorkspaceContext() {
  const context = useContext(SuhufWorkspaceContext);
  if (!context)
    throw new Error(
      'useSuhufWorkspaceContext must be used inside SuhufWorkspaceProvider'
    );
  return context;
}

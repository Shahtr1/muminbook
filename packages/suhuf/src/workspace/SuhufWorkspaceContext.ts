import { createContext } from 'react';
import type { WorkspaceContext } from './workspaceTypes';

export const SuhufWorkspaceContext = createContext<WorkspaceContext | null>(
  null
);

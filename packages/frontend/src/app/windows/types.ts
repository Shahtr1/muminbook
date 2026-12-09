import type { QueryKey } from '@tanstack/react-query';

export interface WorkspaceWindow {
  _id: string;
  type: string;
  typeId: { _id: string; title?: string } | null;
}

export interface WindowApp {
  route: string;
  rename: (id: string, title: string) => void;
  contentQueryKey: (id: string) => QueryKey;
}

export interface WindowTab {
  id: string;
  title?: string;
  path: string;
  rename: (title: string) => void;
  contentQueryKey: QueryKey;
}

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BookWorkspacesDialog,
  ExplorerRoutesProvider,
} from '@muminbook/explorer';
import { getBookWorkspaces, suhufIdentity } from '@muminbook/suhuf';
import { useOpenLibrarySource } from '../window-apps/suhuf/hooks/useOpenLibrarySource';
import useAuth from '@/features/auth/useAuth';
import { useAndroidBookDownloads } from './useAndroidBookDownloads';

type Chooser = {
  source: string;
  name: string;
  workspaces: { id: string; title: string }[];
  loading?: boolean;
  failed?: boolean;
  opening?: string;
};

export function ExplorerIntegration({
  children,
  basePath,
}: {
  children: ReactNode;
  basePath: string;
}) {
  const open = useOpenLibrarySource();
  const location = useLocation();
  const { user } = useAuth();
  const bookDownloads = useAndroidBookDownloads();
  const [chooser, setChooser] = useState<Chooser>();
  const request = useRef(0);
  const controller = useRef<AbortController | undefined>(undefined);
  const cancel = () => {
    request.current++;
    controller.current?.abort();
    setChooser(undefined);
  };
  useEffect(() => {
    setChooser(undefined);
    return () => {
      request.current++;
      controller.current?.abort();
    };
  }, [location.key]);
  const load = async (source: string, name: string, autoOpen = true) => {
    const token = ++request.current;
    controller.current?.abort();
    controller.current = new AbortController();
    setChooser({ source, name, workspaces: [], loading: true });
    try {
      const workspaces = await getBookWorkspaces(
        source,
        controller.current.signal
      );
      if (token !== request.current) return;
      if (!workspaces.length && autoOpen) {
        setChooser(undefined);
        await open('book', source, name);
      } else setChooser({ source, name, workspaces });
    } catch {
      if (token === request.current)
        setChooser({ source, name, workspaces: [], failed: true });
    }
  };
  const choose = async (id?: string) => {
    if (!chooser || chooser.opening) return;
    const token = request.current;
    setChooser({ ...chooser, opening: id ?? 'new' });
    const success = await open('book', chooser.source, chooser.name, id);
    if (token !== request.current) return;
    if (success) setChooser(undefined);
    else if (id) await load(chooser.source, chooser.name, false);
    else setChooser({ ...chooser, opening: undefined });
  };
  return (
    <ExplorerRoutesProvider
      basePath={basePath}
      accountId={user?._id}
      bookDownloads={bookDownloads}
      onOpenBook={(source, name) => {
        if (!chooser?.opening) void load(source, name);
      }}
      onOpenFile={(id, name) => {
        void open('file', id, name);
      }}
    >
      {children}
      {chooser && (
        <BookWorkspacesDialog
          key={chooser.source}
          book={chooser.name}
          workspaces={chooser.workspaces}
          loading={chooser.loading}
          failed={chooser.failed}
          opening={chooser.opening}
          workspaceIcon={suhufIdentity.icon}
          onSelect={(id) => {
            void choose(id);
          }}
          onNew={() => {
            void choose();
          }}
          onClose={cancel}
          onRetry={() => {
            void load(chooser.source, chooser.name, false);
          }}
        />
      )}
    </ExplorerRoutesProvider>
  );
}

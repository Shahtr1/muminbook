import type { DocumentNode, NativeDocument } from '@muminbook/core';
import { getDocument, saveDocument } from '@muminbook/web/files/resources';
import { citationQueryKey } from '../services/suhuf.service';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

type SaveStatus = 'saved' | 'pending' | 'saving' | 'failed' | 'conflict';

class DocumentDraft {
  private listeners = new Set<() => void>();
  private timer?: ReturnType<typeof setTimeout>;
  private inFlight = false;
  private protecting = false;
  private protectDraft = (event: BeforeUnloadEvent) => {
    if (!this.validSession()) return;
    event.preventDefault();
    event.returnValue = true;
  };
  private state: {
    draft: NativeDocument;
    status: SaveStatus;
    latest?: NativeDocument;
    citationUnavailable?: boolean;
    saveError?: string;
  };

  constructor(
    private readonly id: string,
    private readonly validSession: () => boolean,
    initial: NativeDocument,
    private readonly onSaved: (document: NativeDocument) => void
  ) {
    this.state = { draft: initial, status: 'saved' };
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  snapshot = () => this.state;

  acceptSaved(initial: NativeDocument) {
    if (
      this.state.status === 'saved' &&
      initial.revision > this.state.draft.revision
    ) {
      this.publish({ draft: initial, status: 'saved' });
    }
  }

  private publish(state: typeof this.state) {
    this.state = state;
    const protect = state.status !== 'saved' && this.validSession();
    if (protect !== this.protecting) {
      this.protecting = protect;
      if (protect) window.addEventListener('beforeunload', this.protectDraft);
      else window.removeEventListener('beforeunload', this.protectDraft);
    }
    this.listeners.forEach((listener) => listener());
  }

  dispose() {
    clearTimeout(this.timer);
    window.removeEventListener('beforeunload', this.protectDraft);
    this.protecting = false;
    this.listeners.clear();
  }

  change = (content: DocumentNode) => {
    const { draft, status } = this.state;
    this.publish({
      ...this.state,
      draft: { ...draft, content },
      status: status === 'saved' ? 'pending' : status,
    });
    if (this.state.status === 'pending') {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.save(), 650);
    }
  };

  save = async () => {
    clearTimeout(this.timer);
    if (
      !this.validSession() ||
      this.inFlight ||
      this.state.status === 'saved' ||
      this.state.status === 'conflict'
    )
      return;
    this.inFlight = true;
    const { draft } = this.state;
    this.publish({ draft, status: 'saving' });
    try {
      const saved = await saveDocument(this.id, draft);
      const current = this.state.draft;
      this.publish({
        draft: { ...current, revision: saved.revision },
        status: current === draft ? 'saved' : 'pending',
      });
      if (this.validSession()) this.onSaved(saved);
    } catch (error) {
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? error.status
          : undefined;
      this.publish({
        draft: this.state.draft,
        status: status === 409 ? 'conflict' : 'failed',
        ...(status === 422 && { citationUnavailable: true }),
        ...((status === 400 || status === 413 || status === 429) &&
          typeof error === 'object' &&
          error !== null &&
          'message' in error &&
          typeof error.message === 'string' && { saveError: error.message }),
      });
    } finally {
      this.inFlight = false;
    }
    if (this.state.status === 'pending') void this.save();
  };

  compare = async () => {
    const latest = await getDocument(this.id);
    if (this.validSession() && this.state.status === 'conflict')
      this.publish({ ...this.state, latest });
  };

  useSavedVersion = async () => {
    const { draft, latest, status } = this.state;
    if (!this.validSession() || !latest || status !== 'conflict') return false;
    const saved = await getDocument(this.id);
    if (!this.validSession() || this.state.status !== 'conflict') return false;
    if (this.state.draft !== draft) {
      this.publish({ ...this.state, latest: saved });
      return false;
    }
    this.publish({ draft: saved, status: 'saved' });
    return true;
  };

  saveAfterReview = () => {
    const { draft, latest } = this.state;
    if (!this.validSession() || !latest || this.state.status !== 'conflict')
      return;
    this.publish({
      draft: { ...draft, revision: latest.revision },
      status: 'pending',
    });
    return this.save();
  };
}

export function useDocumentDraft(id: string, initial: NativeDocument) {
  const client = useQueryClient();
  const key = ['suhuf-document-draft', id];
  const initialize = () => {
    const draft: DocumentDraft = new DocumentDraft(
      id,
      () => client.getQueryData(key) === draft,
      initial,
      (saved) => {
        client.setQueryData<NativeDocument>(
          ['suhuf-document', id],
          (current) =>
            current && current.revision > saved.revision ? current : saved
        );
        void client.invalidateQueries({
          predicate: ({ queryKey }) => queryKey.includes(citationQueryKey[0]),
        });
        void client.invalidateQueries({
          predicate: ({ queryKey }) =>
            queryKey.includes('suhuf-document-backlinks'),
        });
      }
    );
    const unsubscribe = client.getQueryCache().subscribe((event) => {
      if (
        event.type === 'removed' &&
        event.query.queryKey[0] === key[0] &&
        event.query.queryKey[1] === id
      ) {
        draft.dispose();
        unsubscribe();
      }
    });
    return draft;
  };
  const { data: store } = useQuery({
    queryKey: key,
    queryFn: initialize,
    enabled: false,
    initialData: initialize,
    gcTime: Infinity,
  });
  const state = useSyncExternalStore(store.subscribe, store.snapshot);

  useEffect(() => {
    store.acceptSaved(initial);
  }, [initial, store]);

  useEffect(
    () => () => {
      if (store.snapshot().status === 'pending') void store.save();
    },
    [store]
  );

  return {
    ...state,
    change: store.change,
    save: store.save,
    compare: store.compare,
    saveAfterReview: store.saveAfterReview,
    useSavedVersion: store.useSavedVersion,
  };
}

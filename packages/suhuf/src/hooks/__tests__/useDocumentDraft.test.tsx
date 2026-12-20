import type { NativeDocument } from '@muminbook/core';
import { getDocument, saveDocument } from '@muminbook/web/files/resources';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { useDocumentDraft } from '../useDocumentDraft';

vi.mock('@muminbook/web/files/resources', () => ({
  saveDocument: vi.fn(),
  getDocument: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers();
});
const clients = new Set<QueryClient>();
afterEach(() => {
  for (const client of clients) client.clear();
  clients.clear();
  vi.useRealTimers();
});

it('serializes a new edit behind a save already in flight', async () => {
  const initial: NativeDocument = {
    schemaVersion: 1,
    revision: 0,
    content: { type: 'doc' },
  };
  const first = { type: 'doc', content: [{ type: 'paragraph' }] };
  const second = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'More notes' }] },
    ],
  };
  const pending = Promise.withResolvers<NativeDocument>();
  vi.mocked(saveDocument)
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce({ ...initial, revision: 2, content: second });
  const client = new QueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useDocumentDraft('notes', initial), {
    wrapper,
  });

  act(() => {
    result.current.change(first);
    void result.current.save();
    result.current.change(second);
  });
  expect(saveDocument).toHaveBeenCalledExactlyOnceWith('notes', {
    ...initial,
    content: first,
  });
  await act(async () =>
    pending.resolve({ ...initial, revision: 1, content: first })
  );
  expect(saveDocument).toHaveBeenLastCalledWith('notes', {
    ...initial,
    revision: 1,
    content: second,
  });
  expect(result.current.draft).toMatchObject({ revision: 2, content: second });
  expect(result.current.status).toBe('saved');
});

const savedDocument: NativeDocument = {
  schemaVersion: 1,
  revision: 3,
  content: { type: 'doc' },
};
const editedContent = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [{ type: 'text', text: 'Unsaved mobile notes' }],
    },
  ],
};
function draftSetup(client = new QueryClient()) {
  clients.add(client);
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

it('flushes pending text when a file tab or its remote-deleted workspace unmounts', async () => {
  vi.mocked(saveDocument).mockResolvedValue({
    ...savedDocument,
    content: editedContent,
    revision: 4,
  });
  const { wrapper } = draftSetup();
  const view = renderHook(() => useDocumentDraft('notes', savedDocument), {
    wrapper,
  });
  act(() => view.result.current.change(editedContent));
  await act(async () => view.unmount());
  expect(saveDocument).toHaveBeenCalledExactlyOnceWith('notes', {
    ...savedDocument,
    content: editedContent,
  });
});

it('keeps an offline draft after its Suhuf is removed and recovers it when the file is reopened', async () => {
  vi.mocked(saveDocument).mockRejectedValue(new Error('Offline'));
  const { client, wrapper } = draftSetup();
  const view = renderHook(() => useDocumentDraft('notes', savedDocument), {
    wrapper,
  });
  act(() => view.result.current.change(editedContent));
  await act(async () => view.unmount());
  client.removeQueries({ queryKey: ['suhuf', 'deleted-workspace'] });
  client.removeQueries({ queryKey: ['suhuf-document', 'notes'] });
  const reopened = renderHook(
    () => useDocumentDraft('notes', { ...savedDocument, revision: 9 }),
    { wrapper }
  );
  expect(reopened.result.current.draft).toEqual({
    ...savedDocument,
    content: editedContent,
  });
  expect(reopened.result.current.status).toBe('failed');
  // A newer server revision cannot silently replace the unsaved text.
  vi.mocked(saveDocument).mockRejectedValue({ status: 409 });
  await act(async () => reopened.result.current.save());
  expect(reopened.result.current.status).toBe('conflict');
  expect(reopened.result.current.draft.content).toEqual(editedContent);
});

it('requires reviewing the new server revision before replacing a conflicting file', async () => {
  const latest = { ...savedDocument, revision: 6 };
  vi.mocked(saveDocument)
    .mockRejectedValueOnce({ status: 409 })
    .mockResolvedValueOnce({ ...latest, revision: 7, content: editedContent });
  vi.mocked(getDocument).mockResolvedValue(latest);
  const { wrapper } = draftSetup();
  const { result } = renderHook(
    () => useDocumentDraft('notes', savedDocument),
    { wrapper }
  );
  act(() => result.current.change(editedContent));
  await act(async () => result.current.save());
  await act(async () => result.current.save());
  expect(saveDocument).toHaveBeenCalledTimes(1);
  act(() => result.current.saveAfterReview());
  expect(saveDocument).toHaveBeenCalledTimes(1);
  await act(async () => result.current.compare());
  expect(result.current.latest).toEqual(latest);
  await act(async () => result.current.saveAfterReview());
  expect(saveDocument).toHaveBeenLastCalledWith('notes', {
    ...latest,
    content: editedContent,
  });
  expect(result.current.status).toBe('saved');
});

it('does not send a queued draft after the account query cache has been cleared', async () => {
  const { client, wrapper } = draftSetup();
  const { result, unmount } = renderHook(
    () => useDocumentDraft('notes', savedDocument),
    { wrapper }
  );
  act(() => result.current.change(editedContent));
  client.clear();
  await act(async () => unmount());
  expect(saveDocument).not.toHaveBeenCalled();
});

it('keeps reload protection after a remote close leaves an offline draft, and releases it on logout', async () => {
  vi.mocked(saveDocument).mockRejectedValue(new Error('Offline'));
  const { client, wrapper } = draftSetup();
  const { result, unmount } = renderHook(
    () => useDocumentDraft('notes', savedDocument),
    { wrapper }
  );
  act(() => result.current.change(editedContent));
  await act(async () => unmount());
  const protectedReload = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(protectedReload);
  expect(protectedReload.defaultPrevented).toBe(true);
  client.clear();
  const signedOutReload = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(signedOutReload);
  expect(signedOutReload.defaultPrevented).toBe(false);
});

it('uses the latest saved version without writing to the server or keeping a conflict open', async () => {
  const reviewed = { ...savedDocument, revision: 6 };
  const newest = {
    ...savedDocument,
    revision: 7,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Latest saved text' }],
        },
      ],
    },
  };
  vi.mocked(saveDocument).mockRejectedValue({ status: 409 });
  vi.mocked(getDocument)
    .mockResolvedValueOnce(reviewed)
    .mockResolvedValueOnce(newest);
  const { wrapper } = draftSetup();
  const { result } = renderHook(
    () => useDocumentDraft('notes', savedDocument),
    { wrapper }
  );
  act(() => result.current.change(editedContent));
  await act(async () => result.current.save());
  await act(async () => result.current.compare());
  await act(async () => {
    expect(await result.current.useSavedVersion()).toBe(true);
  });
  expect(result.current.draft).toEqual(newest);
  expect(result.current.status).toBe('saved');
  expect(result.current.latest).toBeUndefined();
  expect(saveDocument).toHaveBeenCalledTimes(1);
});

it('preserves edits typed while the saved-version choice is being fetched', async () => {
  const latest = { ...savedDocument, revision: 6 };
  const pending = Promise.withResolvers<NativeDocument>();
  vi.mocked(saveDocument).mockRejectedValue({ status: 409 });
  vi.mocked(getDocument)
    .mockResolvedValueOnce(latest)
    .mockReturnValueOnce(pending.promise);
  const { wrapper } = draftSetup();
  const { result } = renderHook(
    () => useDocumentDraft('notes', savedDocument),
    { wrapper }
  );
  act(() => result.current.change(editedContent));
  await act(async () => result.current.save());
  await act(async () => result.current.compare());
  let accepting: Promise<boolean>;
  act(() => {
    accepting = result.current.useSavedVersion();
  });
  const next = {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'New typing during review' }],
      },
    ],
  };
  act(() => result.current.change(next));
  await act(async () => {
    pending.resolve(latest);
    expect(await accepting).toBe(false);
  });
  expect(result.current.draft.content).toEqual(next);
  expect(result.current.status).toBe('conflict');
  expect(saveDocument).toHaveBeenCalledTimes(1);
});

it('keeps both texts available when loading the saved version fails', async () => {
  const latest = { ...savedDocument, revision: 6 };
  const failure = new Error('Offline');
  vi.mocked(saveDocument).mockRejectedValue({ status: 409 });
  vi.mocked(getDocument)
    .mockResolvedValueOnce(latest)
    .mockRejectedValueOnce(failure);
  const { wrapper } = draftSetup();
  const { result } = renderHook(
    () => useDocumentDraft('notes', savedDocument),
    { wrapper }
  );
  act(() => result.current.change(editedContent));
  await act(async () => result.current.save());
  await act(async () => result.current.compare());
  await act(async () => {
    await expect(result.current.useSavedVersion()).rejects.toBe(failure);
  });
  expect(result.current.draft.content).toEqual(editedContent);
  expect(result.current.latest).toEqual(latest);
  expect(result.current.status).toBe('conflict');
});

it('requires another review if a device saves again before Keep my draft finishes', async () => {
  const reviewed = { ...savedDocument, revision: 6 };
  vi.mocked(saveDocument).mockRejectedValue({ status: 409 });
  vi.mocked(getDocument).mockResolvedValue(reviewed);
  const { wrapper } = draftSetup();
  const { result } = renderHook(
    () => useDocumentDraft('notes', savedDocument),
    { wrapper }
  );
  act(() => result.current.change(editedContent));
  await act(async () => result.current.save());
  await act(async () => result.current.compare());
  await act(async () => result.current.saveAfterReview());
  expect(saveDocument).toHaveBeenLastCalledWith('notes', {
    ...savedDocument,
    revision: reviewed.revision,
    content: editedContent,
  });
  expect(result.current.status).toBe('conflict');
  expect(result.current.latest).toBeUndefined();
  expect(result.current.draft.content).toEqual(editedContent);
});

import type { NativeDocument } from '@muminbook/core';
import { saveDocument } from '@muminbook/web/files/resources';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { expect, it, vi } from 'vitest';
import { useDocumentDraft } from '../useDocumentDraft';

vi.mock('@muminbook/web/files/resources', () => ({ saveDocument: vi.fn() }));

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

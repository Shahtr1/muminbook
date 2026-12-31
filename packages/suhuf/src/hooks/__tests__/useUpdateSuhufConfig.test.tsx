import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUpdateSuhufConfig } from '../useUpdateSuhufConfig';
import { useSuhuf } from '../useSuhuf';
import * as services from '../../services/suhuf.service';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import React from 'react';

vi.mock('../../services/suhuf.service', () => ({
  updateSuhufConfig: vi.fn(),
  getSuhuf: vi.fn(),
}));

vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: vi.fn(),
}));

describe('useUpdateSuhufConfig (Workspace version)', () => {
  let mockToast;
  let testQueryClient;

  beforeEach(() => {
    mockToast = { error: vi.fn() };
    useXToast.mockReturnValue(mockToast);
    vi.clearAllMocks();

    testQueryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const wrapper = ({ children }) => (
    <QueryClientProvider client={testQueryClient}>
      {children}
    </QueryClientProvider>
  );

  it('preserves pending configuration when a workspace is reopened', async () => {
    const id = 'reopened';
    const saved = {
      _id: id,
      config: { layout: { isBottomTabOpen: false, connectionTabs: [] } },
    };
    const next = {
      ...saved,
      config: { layout: { ...saved.config.layout, isBottomTabOpen: true } },
    };
    testQueryClient.setQueryData(['suhuf', id], saved);
    vi.mocked(services.getSuhuf).mockResolvedValue(saved);
    const response = Promise.withResolvers<typeof next>();
    vi.mocked(services.updateSuhufConfig).mockReturnValueOnce(response.promise);
    const mutation = renderHook(() => useUpdateSuhufConfig(id), { wrapper });
    mutation.result.current.mutate({ layout: { isBottomTabOpen: true } });
    await waitFor(() => expect(services.updateSuhufConfig).toHaveBeenCalled());
    mutation.unmount();

    const reopened = renderHook(() => useSuhuf(id), { wrapper });
    expect(reopened.result.current.data).toEqual(next);
    expect(services.getSuhuf).not.toHaveBeenCalled();
    response.resolve(next);
    await waitFor(() => expect(testQueryClient.isMutating()).toBe(0));
    expect(reopened.result.current.data).toEqual(next);
  });

  /* ------------------------------------------------------------------ */
  /* BASIC */
  /* ------------------------------------------------------------------ */

  it('returns mutation object', () => {
    const { result } = renderHook(() => useUpdateSuhufConfig('id-1'), {
      wrapper,
    });

    expect(result.current.mutate).toBeDefined();
    expect(result.current.mutateAsync).toBeDefined();
  });

  /* ------------------------------------------------------------------ */
  /* SERVICE CALL */
  /* ------------------------------------------------------------------ */

  it('calls service with layout update', async () => {
    services.updateSuhufConfig.mockResolvedValue({});

    const { result } = renderHook(() => useUpdateSuhufConfig('id-1'), {
      wrapper,
    });

    result.current.mutate({ layout: { isSplit: true } });

    await waitFor(() => {
      expect(services.updateSuhufConfig).toHaveBeenCalledWith('id-1', {
        layout: { isSplit: true },
      });
    });
  });

  it('sends a revision when closing the last Connections tab', async () => {
    testQueryClient.setQueryData(['suhuf', 'connections'], {
      _id: 'connections',
      tabsRevision: 3,
      config: {
        layout: {
          connectionTabs: [
            { kind: 'book', source: 'sahih', name: 'Translation' },
          ],
        },
      },
    });
    services.updateSuhufConfig.mockResolvedValue({
      tabsRevision: 4,
      config: { layout: { connectionTabs: [] } },
    });
    const { result } = renderHook(() => useUpdateSuhufConfig('connections'), {
      wrapper,
    });
    await result.current.mutateAsync({ layout: { connectionTabs: [] } });
    expect(services.updateSuhufConfig).toHaveBeenCalledWith('connections', {
      layout: { connectionTabs: [] },
      tabsRevision: 3,
    });
    expect(
      testQueryClient.getQueryData(['suhuf', 'connections']).config.layout
        .connectionTabs
    ).toEqual([]);
  });

  /* ------------------------------------------------------------------ */
  /* OPTIMISTIC LAYOUT MERGE */
  /* ------------------------------------------------------------------ */

  it('deep merges layout optimistically', async () => {
    const suhufId = 'id-2';

    const existing = {
      id: suhufId,
      config: {
        layout: {
          isSplit: false,
          isLeftTabOpen: true,
        },
      },
    };

    testQueryClient.setQueryData(['suhuf', suhufId], existing);
    services.updateSuhufConfig.mockResolvedValue({});

    const { result } = renderHook(() => useUpdateSuhufConfig(suhufId), {
      wrapper,
    });

    result.current.mutate({ layout: { isSplit: true } });

    await waitFor(() => {
      const cached = testQueryClient.getQueryData(['suhuf', suhufId]);

      expect(cached.config.layout).toEqual({
        isSplit: true,
        isLeftTabOpen: true,
      });
    });
  });

  it('optimistically saves the selected Quran ayah without replacing other config', async () => {
    const suhufId = 'id-recitation';
    testQueryClient.setQueryData(['suhuf', suhufId], {
      id: suhufId,
      config: { layout: { isSplit: true }, recitationAyah: 1 },
    });
    services.updateSuhufConfig.mockResolvedValue({});

    const { result } = renderHook(() => useUpdateSuhufConfig(suhufId), {
      wrapper,
    });
    result.current.mutate({ recitationAyah: 255 });

    await waitFor(() => {
      expect(testQueryClient.getQueryData(['suhuf', suhufId]).config).toEqual({
        layout: { isSplit: true },
        recitationAyah: 255,
      });
    });
  });

  /* ------------------------------------------------------------------ */
  /* PANELS REPLACEMENT */
  /* ------------------------------------------------------------------ */

  it('replaces panels fully', async () => {
    const suhufId = 'id-3';

    const existing = {
      id: suhufId,
      config: {
        layout: {},
        panels: [{ id: 1 }],
      },
    };

    testQueryClient.setQueryData(['suhuf', suhufId], existing);
    services.updateSuhufConfig.mockResolvedValue({});

    const { result } = renderHook(() => useUpdateSuhufConfig(suhufId), {
      wrapper,
    });

    const newPanels = [{ id: 2 }];

    result.current.mutate({ panels: newPanels });

    await waitFor(() => {
      const cached = testQueryClient.getQueryData(['suhuf', suhufId]);
      expect(cached.config.panels).toEqual(newPanels);
    });
  });

  /* ------------------------------------------------------------------ */
  /* ROLLBACK ON ERROR */
  /* ------------------------------------------------------------------ */

  it.each([
    {},
    { tabsRevision: 4 },
    { tabsRevision: 4, unavailableFileIds: ['trashed'] },
  ])(
    'rolls back on error without changing saved metadata: %j',
    async (metadata) => {
      const suhufId = 'id-4';

      const existing = {
        id: suhufId,
        ...metadata,
        config: {
          layout: { isSplit: false },
        },
      };

      testQueryClient.setQueryData(['suhuf', suhufId], existing);
      services.updateSuhufConfig.mockRejectedValue(new Error('Fail'));

      const { result } = renderHook(() => useUpdateSuhufConfig(suhufId), {
        wrapper,
      });

      result.current.mutate({ layout: { isSplit: true } });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      const cached = testQueryClient.getQueryData(['suhuf', suhufId]);
      expect(cached).toEqual(existing);
    }
  );

  /* ------------------------------------------------------------------ */
  /* ERROR TOAST */
  /* ------------------------------------------------------------------ */

  it('calls toast on error', async () => {
    services.updateSuhufConfig.mockRejectedValue(new Error('Boom'));

    const { result } = renderHook(() => useUpdateSuhufConfig('id-5'), {
      wrapper,
    });

    result.current.mutate({ layout: { isSplit: true } });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalled();
    });
  });

  it('does not alert for a pending save after its workspace is deleted', async () => {
    const id = 'deleted-while-saving';
    testQueryClient.setQueryData(['suhuf', id], {
      _id: id,
      config: { layout: { isSplit: false } },
    });
    const save = Promise.withResolvers<never>();
    vi.mocked(services.updateSuhufConfig).mockReturnValue(save.promise);
    const { result } = renderHook(() => useUpdateSuhufConfig(id), { wrapper });
    result.current.mutate({ layout: { isSplit: true } });
    await waitFor(() => expect(services.updateSuhufConfig).toHaveBeenCalled());
    result.current.mutate({ recitationAyah: 12 });
    testQueryClient.removeQueries({ queryKey: ['suhuf', id] });
    save.reject(new Error('Suhuf not found'));
    await waitFor(() => expect(testQueryClient.isMutating()).toBe(0));
    expect(services.updateSuhufConfig).toHaveBeenCalledTimes(1);
    expect(mockToast.error).not.toHaveBeenCalled();
    expect(testQueryClient.getQueryData(['suhuf', id])).toBeUndefined();
  });

  /* ------------------------------------------------------------------ */
  /* mutateAsync */
  /* ------------------------------------------------------------------ */

  it('supports mutateAsync', async () => {
    const response = { id: 'id-6' };
    services.updateSuhufConfig.mockResolvedValue(response);

    const { result } = renderHook(() => useUpdateSuhufConfig('id-6'), {
      wrapper,
    });

    const data = await result.current.mutateAsync({
      layout: { isSplit: true },
    });

    expect(data).toEqual(response);
  });

  /* ------------------------------------------------------------------ */
  /* MULTIPLE MUTATIONS */
  /* ------------------------------------------------------------------ */

  it('handles multiple sequential mutations', async () => {
    services.updateSuhufConfig.mockResolvedValue({});

    const { result } = renderHook(() => useUpdateSuhufConfig('id-7'), {
      wrapper,
    });

    result.current.mutate({ layout: { isSplit: true } });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    result.current.mutate({ layout: { isLeftTabOpen: false } });

    await waitFor(() => {
      expect(services.updateSuhufConfig).toHaveBeenCalledTimes(2);
    });
  });

  it('publishes successive pane and layout changes before a save resolves', async () => {
    const suhufId = 'immediate';
    const key = ['suhuf', suhufId];
    testQueryClient.setQueryData(key, {
      _id: suhufId,
      config: { layout: { isSplit: true } },
    });
    let releaseFirst;
    services.updateSuhufConfig
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            releaseFirst = resolve;
          })
      )
      .mockResolvedValue({});
    const { result } = renderHook(() => useUpdateSuhufConfig(suhufId), {
      wrapper,
    });

    const panels = [
      { direction: 'left', fileType: 'none', active: false },
      { direction: 'right', fileType: 'none', active: true },
    ] as const;
    result.current.mutate({ panels: [...panels] });
    expect(testQueryClient.getQueryData(key).config.panels).toEqual(panels);
    result.current.mutate({ layout: { isBottomTabOpen: true } });
    expect(testQueryClient.getQueryData(key).config).toEqual({
      layout: { isSplit: true, isBottomTabOpen: true },
      panels,
    });

    await waitFor(() =>
      expect(services.updateSuhufConfig).toHaveBeenCalledTimes(1)
    );
    releaseFirst({ config: { layout: { isSplit: true }, panels } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(
      testQueryClient.getQueryData(key).config.layout.isBottomTabOpen
    ).toBe(true);
  });

  it('serializes writes across callers and preserves newer fields when an earlier write fails', async () => {
    const suhufId = 'concurrent';
    const key = ['suhuf', suhufId];
    testQueryClient.setQueryData(key, {
      _id: suhufId,
      config: {
        layout: { sidebarWidth: 150, splitRatio: [75, 25] },
        positions: { aa: { id: 'verse-1', offset: 0 } },
        connectionTargets: { aa: { kind: 'book', uuid: 1 } },
        fileTreeFolders: { archive: false, study: true },
      },
    });
    let rejectFirst;
    services.updateSuhufConfig
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject;
          })
      )
      .mockResolvedValueOnce({});
    const { result } = renderHook(
      () => ({
        first: useUpdateSuhufConfig(suhufId),
        second: useUpdateSuhufConfig(suhufId),
      }),
      { wrapper }
    );
    result.current.first.mutate({
      layout: { sidebarWidth: 220, splitRatio: [60, 40] },
      fileTreeFolders: { archive: true },
      connectionTargets: { aa: { kind: 'book', uuid: 2 } },
    });
    const next = {
      layout: { sidebarWidth: 300 },
      positions: { bb: { id: 'verse-2', offset: 3 } },
      connectionTargets: { bb: { kind: 'book' as const, uuid: 3 } },
      fileTreeFolders: { study: false, draft: true },
    };
    result.current.second.mutate(next);
    await waitFor(() => {
      expect(testQueryClient.getQueryData(key).config.layout.sidebarWidth).toBe(
        300
      );
      expect(services.updateSuhufConfig).toHaveBeenCalledTimes(1);
    });
    rejectFirst(new Error('Save failed'));
    await waitFor(() =>
      expect(services.updateSuhufConfig).toHaveBeenLastCalledWith(suhufId, next)
    );
    expect(testQueryClient.getQueryData(key).config).toEqual({
      layout: { sidebarWidth: 300, splitRatio: [75, 25] },
      fileTreeFolders: { archive: false, study: false, draft: true },
      positions: {
        aa: { id: 'verse-1', offset: 0 },
        bb: { id: 'verse-2', offset: 3 },
      },
      connectionTargets: {
        aa: { kind: 'book', uuid: 1 },
        bb: { kind: 'book', uuid: 3 },
      },
    });
  });

  /* ------------------------------------------------------------------ */
  /* STATE FLAGS */
  /* ------------------------------------------------------------------ */

  it('isIdle initially', () => {
    const { result } = renderHook(() => useUpdateSuhufConfig('id-8'), {
      wrapper,
    });

    expect(result.current.isIdle).toBe(true);
  });

  it('isPending during request', async () => {
    services.updateSuhufConfig.mockImplementation(
      () => new Promise((res) => setTimeout(() => res({}), 100))
    );

    const { result } = renderHook(() => useUpdateSuhufConfig('id-9'), {
      wrapper,
    });

    result.current.mutate({ layout: { isSplit: true } });

    await waitFor(() => {
      expect(result.current.isPending).toBe(true);
    });
  });

  /* ------------------------------------------------------------------ */
  /* EDGE CASES */
  /* ------------------------------------------------------------------ */

  it('handles undefined cache safely', async () => {
    services.updateSuhufConfig.mockResolvedValue({});

    const { result } = renderHook(() => useUpdateSuhufConfig('id-10'), {
      wrapper,
    });

    result.current.mutate({ layout: { isSplit: true } });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
  });

  it('handles different suhufIds independently', async () => {
    services.updateSuhufConfig.mockResolvedValue({});

    const { result: r1 } = renderHook(() => useUpdateSuhufConfig('id-A'), {
      wrapper,
    });

    const { result: r2 } = renderHook(() => useUpdateSuhufConfig('id-B'), {
      wrapper,
    });

    r1.current.mutate({ layout: { isSplit: true } });
    r2.current.mutate({ layout: { isSplit: false } });

    await waitFor(() => {
      expect(services.updateSuhufConfig).toHaveBeenCalledWith('id-A', {
        layout: { isSplit: true },
      });

      expect(services.updateSuhufConfig).toHaveBeenCalledWith('id-B', {
        layout: { isSplit: false },
      });
    });
  });
  it('uses the confirmed tab revision for queued saves and refreshes after a stale save is rejected', async () => {
    const key = ['suhuf', 'revisions'];
    testQueryClient.setQueryData(key, {
      _id: 'revisions',
      tabsRevision: 4,
      config: { panels: [] },
    });
    services.updateSuhufConfig
      .mockResolvedValueOnce({ tabsRevision: 5, config: { panels: [] } })
      .mockRejectedValueOnce({ status: 409 });
    const refresh = vi.spyOn(testQueryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUpdateSuhufConfig('revisions'), {
      wrapper,
    });
    result.current.mutate({ panels: [] });
    result.current.mutate({ panels: [] });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(services.updateSuhufConfig).toHaveBeenNthCalledWith(1, 'revisions', {
      panels: [],
      tabsRevision: 4,
    });
    expect(services.updateSuhufConfig).toHaveBeenNthCalledWith(2, 'revisions', {
      panels: [],
      tabsRevision: 5,
    });
    expect(refresh).toHaveBeenCalledWith({ queryKey: key, exact: true });
    expect(testQueryClient.getQueryData(key).tabsRevision).toBe(5);
  });
});

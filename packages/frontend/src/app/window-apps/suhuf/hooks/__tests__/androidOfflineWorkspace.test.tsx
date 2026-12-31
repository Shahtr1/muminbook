import { IBN_KATHIR_SOURCE } from '@muminbook/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  editionRefreshInterval,
  type OfflineBookSource,
  type OfflineEdition,
} from '../../androidOfflineBooks';
import {
  closeOfflineTab,
  offlineWorkspaceQuery,
} from '../../androidOfflineWorkspace';
import {
  offlineEditionsKey,
  usePrepareAndroidOfflineBooks,
} from '../useAndroidOfflineBooks';
import { useSuhufOfflineWorkspace } from '../useSuhufOfflineWorkspace';

const bridge = vi.hoisted(() => ({
  online: true,
  signedIn: false,
  read: vi.fn(),
  write: vi.fn(),
  toast: vi.fn(),
  list: vi.fn(),
  save: vi.fn(),
  transfers: {},
}));
vi.mock('../../../../platform/platform', () => ({ isAndroidApp: true }));
vi.mock('../../../../platform/useOnline', () => ({
  useOnline: () => bridge.online,
}));
vi.mock('@/features/auth/useAuth', () => {
  const user = { _id: 'reader' };
  return { default: () => ({ user: bridge.signedIn ? user : undefined }) };
});
vi.mock('../../../../platform/android/androidReadingDatabase', () => ({
  readAndroidReadingData: bridge.read,
  writeAndroidReadingData: bridge.write,
}));
vi.mock('@muminbook/web/ui/toast/toast', () => ({
  useToast: () => bridge.toast,
}));
vi.mock('../../androidOfflineBooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../androidOfflineBooks')>()),
  listOfflineEditions: bridge.list,
  saveOfflineEdition: bridge.save,
  getOfflineTransfers: () => bridge.transfers,
}));

const edition = (
  source: OfflineBookSource,
  checkedAt = Date.now()
): OfflineEdition => ({
  source,
  checkedAt,
  revision: 'current',
  copy: `${source}-current`,
  starts: [0],
  surahs: [],
});

function setup(entry = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  vi.resetAllMocks();
  bridge.online = true;
  bridge.signedIn = false;
  bridge.transfers = {};
  bridge.read.mockResolvedValue(undefined);
  bridge.write.mockResolvedValue(undefined);
  bridge.list.mockResolvedValue([]);
});

it('keeps an offline link until its edition is available, then persists the tab and preserves other URL state', async () => {
  const arabic = edition('indopak');
  const translation = edition('sahih');
  const tafsir = edition(IBN_KATHIR_SOURCE);
  bridge.list.mockResolvedValue([arabic, translation]);
  bridge.transfers = { indopak: { progress: 0.5 } };
  const { client, wrapper } = setup(
    `/suhuf?book=${IBN_KATHIR_SOURCE}&from=library`
  );
  const { result } = renderHook(
    () => ({
      workspace: useSuhufOfflineWorkspace(),
      search: useLocation().search,
    }),
    { wrapper }
  );
  await waitFor(() =>
    expect(result.current.workspace.selected?.value).toBe('indopak')
  );
  expect(result.current.workspace.preparingBooks).toBe(true);
  expect(result.current.search).toContain('book=');
  expect(bridge.write).not.toHaveBeenCalled();
  act(() => result.current.workspace.openBook('unknown'));
  expect(bridge.write).not.toHaveBeenCalled();

  act(() =>
    client.setQueryData(offlineEditionsKey, [arabic, translation, tafsir])
  );
  await waitFor(() => expect(result.current.workspace.edition).toEqual(tafsir));
  expect(result.current.search).toBe('?from=library');
  expect(bridge.write).toHaveBeenLastCalledWith('workspace:offline-library', {
    selected: IBN_KATHIR_SOURCE,
    tabs: ['indopak', 'sahih', IBN_KATHIR_SOURCE],
    settings: {},
  });

  bridge.write.mockRejectedValueOnce(new Error('Storage full'));
  act(() =>
    result.current.workspace.update((state) =>
      closeOfflineTab(state, IBN_KATHIR_SOURCE)
    )
  );
  await waitFor(() =>
    expect(bridge.toast).toHaveBeenCalledWith({
      title: 'Could not save your reading state',
      status: 'error',
    })
  );
  expect(result.current.workspace.selected?.value).toBe('indopak');
  expect(result.current.workspace.tabs.map(({ value }) => value)).toEqual([
    'indopak',
    'sahih',
  ]);
});

it('retries both protected books and keeps the available edition if one download fails', async () => {
  const arabic = edition('indopak');
  bridge.list.mockResolvedValueOnce([]).mockResolvedValueOnce([arabic]);
  const retry = Promise.withResolvers<OfflineEdition>();
  bridge.save
    .mockReturnValueOnce(retry.promise)
    .mockRejectedValueOnce(new Error('Offline'));
  const { wrapper } = setup();
  const { result } = renderHook(useSuhufOfflineWorkspace, { wrapper });
  await waitFor(() => expect(result.current.editions.isSuccess).toBe(true));
  let done: Promise<void> | undefined;
  act(() => {
    done = result.current.retryBooks();
  });
  expect(result.current.saving).toBe(true);
  expect(bridge.save.mock.calls).toEqual([
    ['indopak', true],
    ['sahih', true],
  ]);
  await act(async () => {
    retry.resolve(arabic);
    await done;
  });
  expect(result.current.saving).toBe(false);
  await waitFor(() => expect(result.current.edition).toEqual(arabic));
  expect(bridge.toast).toHaveBeenCalledExactlyOnceWith({
    title: 'Could not save both books. Try again when connected.',
    status: 'error',
  });
});

it('prepares stale protected editions on reconnect and refreshes private editions only after sign-in', async () => {
  const arabic = edition('indopak');
  const staleTime = Date.now() - 2 * editionRefreshInterval;
  const oldTranslation = edition('sahih', staleTime);
  const oldTafsir = edition(IBN_KATHIR_SOURCE, staleTime);
  bridge.list.mockResolvedValue([arabic, oldTranslation, oldTafsir]);
  bridge.save
    .mockResolvedValueOnce(edition('sahih'))
    .mockResolvedValueOnce(undefined);
  bridge.online = false;
  const { client, wrapper } = setup();
  const { rerender } = renderHook(usePrepareAndroidOfflineBooks, { wrapper });
  await waitFor(() =>
    expect(client.getQueryData(offlineEditionsKey)).toEqual([
      arabic,
      oldTranslation,
      oldTafsir,
    ])
  );
  expect(bridge.save).not.toHaveBeenCalled();

  bridge.online = true;
  rerender();
  await waitFor(() =>
    expect(
      client
        .getQueryData<OfflineEdition[]>(offlineEditionsKey)
        ?.find(({ source }) => source === 'sahih')?.checkedAt
    ).toBeGreaterThan(staleTime)
  );
  expect(bridge.save.mock.calls).toEqual([['sahih']]);

  bridge.signedIn = true;
  rerender();
  await waitFor(() =>
    expect(
      client
        .getQueryData<OfflineEdition[]>(offlineEditionsKey)
        ?.map(({ source }) => source)
    ).toEqual(['indopak', 'sahih'])
  );
  expect(bridge.save.mock.calls).toEqual([['sahih'], [IBN_KATHIR_SOURCE]]);
});

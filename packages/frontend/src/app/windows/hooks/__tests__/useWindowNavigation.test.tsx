import { Suspense, use, type ReactNode } from 'react';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import {
  MemoryRouter,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { updateNavigationPath } from '@/app/navigation/updateNavigationPath';
import { WindowAudioActivityProvider } from '@muminbook/web/ui/windows/WindowAudioActivityProvider';
import { useReportWindowAudio } from '@muminbook/web/ui/windows/hooks/useWindowAudioActivity';
import type { WindowApp, WorkspaceWindow } from '../../types';
import { useWindowNavigation } from '../useWindowNavigation';

const { useWindows, deleteWindow } = vi.hoisted(() => ({
  useWindows: vi.fn(),
  deleteWindow: vi.fn(),
}));

vi.mock('../useWindows', () => ({ useWindows }));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ success: vi.fn() }),
}));
vi.mock('../useDeleteWindow', () => ({
  useDeleteWindow: () => ({ mutateAsync: deleteWindow }),
}));

const primaryWindow: WorkspaceWindow = {
  _id: 'window-1',
  type: 'Notes',
  typeId: { _id: 'note-1', title: 'First note' },
};
const secondWindow: WorkspaceWindow = {
  _id: 'window-2',
  type: 'References',
  typeId: { _id: 'reference-2', title: 'Second reference' },
};
const thirdWindow: WorkspaceWindow = {
  _id: 'window-3',
  type: 'References',
  typeId: { _id: 'reference-3', title: 'Third reference' },
};
const fourthWindow: WorkspaceWindow = {
  _id: 'window-4',
  type: 'Notes',
  typeId: { _id: 'note-4', title: 'Fourth note' },
};

const windowApps = {
  Notes: {
    identity: { name: 'Notes', icon: () => null },
    route: '/notes/:id',
    rename: vi.fn(),
    contentQueryKey: (id) => ['note', id],
  },
  References: {
    identity: { name: 'References', icon: () => null },
    route: '/references/:id',
    rename: vi.fn(),
    contentQueryKey: (id) => ['reference', id],
  },
} satisfies Record<string, WindowApp>;

function renderNavigation(
  pathname: string,
  apps: Record<string, WindowApp> = windowApps,
  preparingPath?: string,
  clearPlayback?: (id: string) => void
) {
  return renderHook(
    () => ({
      navigation: useWindowNavigation(apps, preparingPath, clearPlayback),
      location: useLocation(),
      navigate: useNavigate(),
      navigationType: useNavigationType(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
      ),
    }
  );
}

it('marks a singleton shell tab busy while its pathname prepares, including saved views', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow] });
  const close = vi.fn();
  const { result } = renderNavigation(
    '/sada?view=now-playing',
    {
      ...windowApps,
      Sada: {
        identity: { name: 'Sada', icon: () => null },
        route: '/sada',
        singleton: { open: false, path: '/sada?view=now-playing', close },
      },
    },
    '/sada'
  );

  const { tabs, activeWindowId, isActiveWindowBusy, closeActiveWindow } =
    result.current.navigation;
  expect(tabs.map(({ pending }) => pending)).toEqual([undefined, 'opening']);
  expect(activeWindowId).toBe('/sada');
  expect(isActiveWindowBusy).toBe(true);
  act(() => closeActiveWindow());
  expect(close).not.toHaveBeenCalled();
});

beforeEach(() => {
  updateNavigationPath('/', false);
  useWindows.mockReset();
  deleteWindow.mockReset();
  deleteWindow.mockImplementation(() => new Promise(() => {}));
  windowApps.Notes.rename.mockReset();
});

it('recognizes a window URL before the saved tabs load', () => {
  useWindows.mockReturnValue({ windows: [] });
  const { result, rerender } = renderNavigation('/notes/note-1');

  expect(result.current.navigation.isWindowRoute).toBe(true);
  expect(result.current.navigation.tabs).toEqual([]);
  expect(result.current.navigation.activeWindowId).toBeUndefined();
  act(() => result.current.navigation.closeActiveWindow());
  expect(deleteWindow).not.toHaveBeenCalled();

  useWindows.mockReturnValue({ windows: [primaryWindow] });
  rerender();

  expect(result.current.navigation.activeWindowId).toBe('window-1');
  expect(result.current.navigation.tabs[0]?.path).toBe('/notes/note-1');
});

it('tracks audio for singleton and per-content tabs until their last source stops', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow, fourthWindow] });
  const apps = {
    ...windowApps,
    Notes: { ...windowApps.Notes, audioSessionId: (id) => `notes:${id}` },
    Sada: {
      identity: { name: 'Sada', icon: () => null },
      route: '/sada',
      audioSessionId: () => 'sada',
      singleton: { open: true, path: '/sada', close: vi.fn() },
    },
  } satisfies Record<string, WindowApp>;
  const { result, rerender } = renderHook(
    ({ firstSource, secondSource, singletonSource }) => {
      useReportWindowAudio(firstSource ? 'notes:note-4' : undefined);
      useReportWindowAudio(secondSource ? 'notes:note-4' : undefined);
      useReportWindowAudio(singletonSource ? 'sada' : undefined);
      return useWindowNavigation(apps);
    },
    {
      initialProps: {
        firstSource: true,
        secondSource: true,
        singletonSource: true,
      },
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={['/notes/note-1']}>
          <WindowAudioActivityProvider>{children}</WindowAudioActivityProvider>
        </MemoryRouter>
      ),
    }
  );
  const playingTabs = () =>
    result.current.tabs.filter((tab) => tab.audioPlaying).map((tab) => tab.id);

  expect(playingTabs()).toEqual(['window-4', '/sada']);
  rerender({ firstSource: false, secondSource: true, singletonSource: false });
  expect(playingTabs()).toEqual(['window-4']);
  rerender({ firstSource: false, secondSource: false, singletonSource: false });
  expect(playingTabs()).toEqual([]);
});

it('opens a tab and minimizes it back to the last regular page', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow] });
  const { result } = renderNavigation('/library/books');

  act(() => {
    result.current.navigation.openWindow(result.current.navigation.tabs[0]);
  });
  expect(result.current.location.pathname).toBe('/notes/note-1');

  act(() => {
    result.current.navigation.minimizeWindow();
  });
  expect(result.current.location.pathname).toBe('/library/books');
  expect(deleteWindow).not.toHaveBeenCalled();
});

it.each([
  {
    sequence: 'regular pages followed by several windows',
    targets: [
      '/library/books',
      '/library/my-files?sort=title#catalog',
      'window-1',
      'window-2',
      'window-3',
    ],
    lastWindow: 'window-3',
    path: '/references/reference-3',
    contentQueryKey: ['reference', 'reference-3'],
  },
  {
    sequence: 'interleaved regular pages and windows',
    targets: [
      'window-1',
      '/library/books',
      'window-2',
      '/library/my-files?sort=title#catalog',
      'window-4',
    ],
    lastWindow: 'window-4',
    path: '/notes/note-4',
    contentQueryKey: ['note', 'note-4'],
  },
])(
  'returns to the most recent regular page after $sequence',
  ({ targets, lastWindow, path, contentQueryKey }) => {
    useWindows.mockReturnValue({
      windows: [primaryWindow, secondWindow, thirdWindow, fourthWindow],
    });
    const { result } = renderNavigation('/dashboard');
    const openTab = (id: string) => {
      const { tabs, openWindow } = result.current.navigation;
      openWindow(tabs.find((tab) => tab.id === id)!);
    };
    for (const target of targets) {
      act(() => {
        if (target.startsWith('/')) result.current.navigate(target);
        else openTab(target);
      });
    }
    expect(result.current.location.pathname).toBe(path);

    const expectRegularPage = () => {
      expect(result.current.location.pathname).toBe('/library/my-files');
      expect(result.current.location.search).toBe('?sort=title');
      expect(result.current.location.hash).toBe('#catalog');
      expect(result.current.navigationType).toBe('REPLACE');
    };
    act(() => result.current.navigation.minimizeWindow());
    expectRegularPage();
    expect(result.current.navigation.tabs).toHaveLength(4);
    expect(deleteWindow).not.toHaveBeenCalled();

    act(() => openTab(lastWindow));
    expect(result.current.location.pathname).toBe(path);
    act(() => result.current.navigation.closeActiveWindow());
    expectRegularPage();
    expect(deleteWindow).toHaveBeenCalledExactlyOnceWith({
      id: lastWindow,
      contentQueryKey,
    });
  }
);

it.each(['closeActiveWindow', 'minimizeWindow'] as const)(
  'replaces the URL with the root on %s when no regular page was visited',
  (action) => {
    useWindows.mockReturnValue({ windows: [primaryWindow] });
    const { result } = renderNavigation('/notes/note-1');

    act(() => result.current.navigation[action]());

    expect(result.current.location.pathname).toBe('/');
    expect(result.current.navigationType).toBe('REPLACE');
  }
);

it('keeps the current page when an inactive tab closes', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow, secondWindow] });
  const { result } = renderNavigation('/notes/note-1');

  act(() => result.current.navigation.closeWindow('window-2'));

  expect(result.current.location.pathname).toBe('/notes/note-1');
  expect(deleteWindow).toHaveBeenCalledWith({
    id: 'window-2',
    contentQueryKey: ['reference', 'reference-2'],
  });
  expect(result.current.navigation.tabs[1].pending).toBe('closing');
});

it('disables the clicked tab before a suspended destination commits', async () => {
  useWindows.mockReturnValue({ windows: [primaryWindow, secondWindow] });
  const destination = Promise.withResolvers<void>();
  const renderDestination = vi.fn();

  function Destination() {
    const { pathname } = useLocation();
    if (pathname === '/notes/note-1') {
      renderDestination();
      use(destination.promise);
    }
    return <output>{pathname}</output>;
  }

  function Shell() {
    const { openWindow, tabs } = useWindowNavigation(windowApps);
    return (
      <>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            disabled={Boolean(tab.pending)}
            onClick={() => openWindow(tab)}
          >
            {tab.title}
          </button>
        ))}
        <Destination />
      </>
    );
  }

  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Suspense fallback="Loading route">
        <Shell />
      </Suspense>
    </MemoryRouter>
  );
  const tab = screen.getByRole('button', { name: 'First note' });
  await act(async () => {
    fireEvent.click(tab);
  });
  expect(renderDestination).toHaveBeenCalled();
  expect(tab).toBeDisabled();
  expect(screen.getByText('/dashboard')).toBeVisible();
  expect(
    screen.getByRole('button', { name: 'Second reference' })
  ).toBeEnabled();
  const attempts = renderDestination.mock.calls.length;
  fireEvent.click(tab);
  expect(renderDestination).toHaveBeenCalledTimes(attempts);

  await act(async () => destination.resolve());
  expect(screen.getByText('/notes/note-1')).toBeVisible();
  expect(tab).toBeEnabled();
});

it('locks a tab when rename is submitted and unlocks it after a failed request', async () => {
  useWindows.mockReturnValue({ windows: [primaryWindow, secondWindow] });
  const rename = Promise.withResolvers<void>();
  windowApps.Notes.rename.mockReturnValue(rename.promise);
  const { result } = renderNavigation('/dashboard');
  const tab = result.current.navigation.tabs[0];

  act(() => {
    tab.rename('New title');
    tab.rename('New title');
  });
  expect(windowApps.Notes.rename).toHaveBeenCalledExactlyOnceWith(
    'note-1',
    'New title'
  );
  expect(result.current.navigation.tabs.map(({ pending }) => pending)).toEqual([
    'renaming',
    undefined,
  ]);

  await act(async () => rename.reject(new Error('Unable to rename')));
  expect(result.current.navigation.tabs[0].pending).toBeUndefined();
});

it('leaves a remotely deleted active window after a successful refresh', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow], isSuccess: true });
  const { result, rerender } = renderNavigation('/notes/note-1');
  useWindows.mockReturnValue({ windows: [], isSuccess: false });
  rerender();
  expect(result.current.location.pathname).toBe('/notes/note-1');
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  rerender();
  expect(result.current.location.pathname).toBe('/');
  expect(deleteWindow).not.toHaveBeenCalled();
});

it('does not move the current screen when another device adds a window', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow], isSuccess: true });
  const { result, rerender } = renderNavigation('/notes/note-1');
  useWindows.mockReturnValue({
    windows: [primaryWindow, secondWindow],
    isSuccess: true,
  });
  rerender();
  expect(result.current.location.pathname).toBe('/notes/note-1');
  expect(result.current.navigation.tabs).toHaveLength(2);
});

it('ignores stale tab list entries after overlapping local closes', async () => {
  const firstDelete = Promise.withResolvers<void>();
  const secondDelete = Promise.withResolvers<void>();
  deleteWindow
    .mockReturnValueOnce(firstDelete.promise)
    .mockReturnValueOnce(secondDelete.promise);
  useWindows.mockReturnValue({
    windows: [primaryWindow, secondWindow],
    isSuccess: true,
  });
  const { result, rerender } = renderNavigation('/notes/note-1');
  const leave = vi.fn();
  act(() => {
    result.current.navigation.closeWindow(primaryWindow._id, leave);
    result.current.navigation.closeWindow(secondWindow._id);
  });
  expect(leave).toHaveBeenCalledOnce();
  useWindows.mockReturnValue({ windows: [secondWindow], isSuccess: true });
  await act(async () => firstDelete.resolve());
  useWindows.mockReturnValue({ windows: [primaryWindow], isSuccess: true });
  await act(async () => secondDelete.resolve());
  expect(result.current.navigation.tabs).toHaveLength(0);
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  rerender();
  expect(result.current.location.pathname).toBe('/notes/note-1');
});

it.each([true, false])(
  'clears local playback only after a successful close (%s)',
  async (success) => {
    const clearPlayback = vi.fn();
    const deletion = Promise.withResolvers<void>();
    deleteWindow.mockReturnValue(deletion.promise);
    useWindows.mockReturnValue({ windows: [primaryWindow], isSuccess: true });
    const { result, rerender } = renderNavigation(
      '/notes/note-1',
      {
        ...windowApps,
        Notes: { ...windowApps.Notes, audioSessionId: (id) => `notes:${id}` },
      },
      undefined,
      clearPlayback
    );

    act(() => result.current.navigation.minimizeWindow());
    expect(clearPlayback).not.toHaveBeenCalled();
    act(() => result.current.navigation.closeWindow(primaryWindow._id));
    expect(clearPlayback).not.toHaveBeenCalled();
    if (success) {
      useWindows.mockReturnValue({ windows: [], isSuccess: true });
      rerender();
      await act(async () => deletion.resolve());
      expect(clearPlayback).toHaveBeenCalledExactlyOnceWith('notes:note-1');
    } else {
      await act(async () => deletion.reject(new Error('Delete failed')));
      expect(clearPlayback).not.toHaveBeenCalled();
      expect(result.current.navigation.tabs).toHaveLength(1);
    }
  }
);

it('stops only a remotely deleted minimized window audio session and preserves the current page', () => {
  const clearPlayback = vi.fn();
  useWindows.mockReturnValue({
    windows: [primaryWindow, secondWindow],
    isSuccess: true,
  });
  const apps = {
    ...windowApps,
    Notes: {
      ...windowApps.Notes,
      audioSessionId: (id?: string) => `notes:${id}`,
    },
  };
  const { result, rerender } = renderNavigation(
    '/dashboard?tab=study#notes',
    apps,
    undefined,
    clearPlayback
  );
  useWindows.mockReturnValue({ windows: [secondWindow], isSuccess: true });
  rerender();
  expect(clearPlayback).toHaveBeenCalledExactlyOnceWith('notes:note-1');
  expect(
    result.current.location.pathname +
      result.current.location.search +
      result.current.location.hash
  ).toBe('/dashboard?tab=study#notes');
  rerender();
  expect(clearPlayback).toHaveBeenCalledTimes(1);
});

it('handles Sada remote close on a saved view without treating a fetch failure as deletion', () => {
  const clearPlayback = vi.fn();
  const sada = {
    identity: { name: 'Sada', icon: () => null },
    route: '/sada',
    stateLoaded: true,
    instanceId: 'first',
    audioSessionId: () => 'sada',
    singleton: { open: true, path: '/sada?view=now-playing', close: vi.fn() },
  };
  const apps = { ...windowApps, Sada: sada };
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  const { result, rerender } = renderNavigation(
    '/sada?view=now-playing',
    apps,
    undefined,
    clearPlayback
  );
  sada.stateLoaded = false;
  sada.singleton.open = false;
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  rerender();
  expect(result.current.location.pathname).toBe('/sada');
  expect(clearPlayback).not.toHaveBeenCalled();
  sada.stateLoaded = true;
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  rerender();
  expect(result.current.location.pathname).toBe('/');
  expect(clearPlayback).toHaveBeenCalledExactlyOnceWith('sada');
});

it('keeps Sada open when the server confirms the first instance ID', () => {
  const clearPlayback = vi.fn();
  const sada = {
    identity: { name: 'Sada', icon: () => null },
    route: '/sada',
    stateLoaded: true,
    instanceId: undefined as string | undefined,
    audioSessionId: () => 'sada',
    singleton: { open: true, path: '/sada', close: vi.fn() },
  };
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  const { result, rerender } = renderNavigation(
    '/sada',
    { ...windowApps, Sada: sada },
    undefined,
    clearPlayback
  );
  sada.instanceId = 'first';
  rerender();
  expect(result.current.location.pathname).toBe('/sada');
  expect(clearPlayback).not.toHaveBeenCalled();
});

it('stops playback from the previous Sada instance when it is closed and reopened between refreshes', () => {
  const clearPlayback = vi.fn();
  const sada = {
    identity: { name: 'Sada', icon: () => null },
    route: '/sada',
    stateLoaded: true,
    instanceId: 'first',
    audioSessionId: () => 'sada',
    singleton: { open: true, path: '/sada', close: vi.fn() },
  };
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  const { result, rerender } = renderNavigation(
    '/dashboard',
    { ...windowApps, Sada: sada },
    undefined,
    clearPlayback
  );
  sada.instanceId = 'second';
  useWindows.mockReturnValue({ windows: [], isSuccess: true });
  rerender();
  expect(result.current.location.pathname).toBe('/dashboard');
  expect(clearPlayback).toHaveBeenCalledExactlyOnceWith('sada');
});

it('does not recreate a missing workspace when arriving at a stale URL', () => {
  useWindows.mockReturnValue({
    windows: [],
    isSuccess: true,
    isFetchedAfterMount: true,
    isFetching: false,
  });
  const { result } = renderNavigation('/notes/deleted');
  expect(result.current.location.pathname).toBe('/notes/deleted');
  expect(deleteWindow).not.toHaveBeenCalled();
});

it('waits for a fresh server response before deciding that a direct URL was deleted', () => {
  useWindows.mockReturnValue({
    windows: [],
    isSuccess: true,
    isFetchedAfterMount: false,
    isFetching: true,
  });
  const { result } = renderNavigation('/notes/loading');
  expect(result.current.location.pathname).toBe('/notes/loading');
});

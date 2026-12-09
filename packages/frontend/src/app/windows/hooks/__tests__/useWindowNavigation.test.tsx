import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { updateNavigationPath } from '@/app/navigation/updateNavigationPath';
import type { WindowApp, WorkspaceWindow } from '../../types';
import { useWindowNavigation } from '../useWindowNavigation';

const { useWindows, deleteWindow } = vi.hoisted(() => ({
  useWindows: vi.fn(),
  deleteWindow: vi.fn(),
}));

vi.mock('../useWindows', () => ({ useWindows }));
vi.mock('../useDeleteWindow', () => ({
  useDeleteWindow: () => ({ mutate: deleteWindow }),
}));

const primaryWindow: WorkspaceWindow = {
  _id: 'window-1',
  type: 'Notes',
  typeId: { _id: 'note-1', title: 'First note' },
};
const secondWindow: WorkspaceWindow = {
  _id: 'window-2',
  type: 'Notes',
  typeId: { _id: 'note-2', title: 'Second note' },
};

const windowApps = {
  Notes: {
    route: '/notes/:id',
    rename: vi.fn(),
    contentQueryKey: (id) => ['note', id],
  },
} satisfies Record<string, WindowApp>;

function renderNavigation(pathname: string) {
  return renderHook(
    () => ({
      navigation: useWindowNavigation(windowApps),
      location: useLocation(),
      navigationType: useNavigationType(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
      ),
    }
  );
}

beforeEach(() => {
  updateNavigationPath('/', false);
  useWindows.mockReset();
  deleteWindow.mockClear();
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

it('switches to the next tab when the active window closes', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow, secondWindow] });
  const { result } = renderNavigation('/notes/note-1');

  act(() => result.current.navigation.closeActiveWindow());

  expect(result.current.location.pathname).toBe('/notes/note-2');
  expect(deleteWindow).toHaveBeenCalledWith({
    id: 'window-1',
    contentQueryKey: ['note', 'note-1'],
  });
});

it('replaces the URL with the root when the final active window closes', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow] });
  const { result } = renderNavigation('/notes/note-1');

  act(() => result.current.navigation.closeActiveWindow());

  expect(result.current.location.pathname).toBe('/');
  expect(result.current.navigationType).toBe('REPLACE');
});

it('keeps the current page when an inactive tab closes', () => {
  useWindows.mockReturnValue({ windows: [primaryWindow, secondWindow] });
  const { result } = renderNavigation('/notes/note-1');

  act(() => result.current.navigation.closeWindow('window-2'));

  expect(result.current.location.pathname).toBe('/notes/note-1');
  expect(deleteWindow).toHaveBeenCalledWith({
    id: 'window-2',
    contentQueryKey: ['note', 'note-2'],
  });
});

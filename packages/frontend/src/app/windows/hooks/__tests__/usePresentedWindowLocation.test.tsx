import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import type { WindowApp } from '../../types';
import { usePresentedWindowLocation } from '../usePresentedWindowLocation';

function renderPresentation(prepare: NonNullable<WindowApp['prepare']>) {
  const apps = {
    Notes: {
      identity: { name: 'Notes', icon: () => null },
      route: '/notes/:id',
      prepare,
      contentQueryKey: (id) => ['notes', id],
      rename: vi.fn(),
    },
  } satisfies Record<string, WindowApp>;
  return renderHook(
    () => ({
      presented: usePresentedWindowLocation(apps),
      navigate: useNavigate(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={['/dashboard?filter=recent#notes']}>
          {children}
        </MemoryRouter>
      ),
    }
  );
}

afterEach(() => vi.useRealTimers());

it('keeps the previous page visible while preparing the window, then animates its entrance', async () => {
  const opening = Promise.withResolvers<void>();
  const prepare = vi.fn(() => opening.promise);
  const { result } = renderPresentation(prepare);

  act(() => result.current.navigate('/notes/one'));
  expect(prepare).toHaveBeenCalledWith('/notes/one');
  expect(result.current.presented.location).toMatchObject({
    pathname: '/dashboard',
    search: '?filter=recent',
    hash: '#notes',
  });

  await act(async () => opening.resolve());
  expect(result.current.presented).toMatchObject({
    location: { pathname: '/notes/one' },
    animateWindow: true,
  });

  act(() => result.current.navigate('/notes/one?panel=right#text'));
  expect(prepare).toHaveBeenCalledTimes(1);
  expect(result.current.presented.location).toMatchObject({
    search: '?panel=right',
    hash: '#text',
  });
});

it('presents the window without an animation if preparation rejects', async () => {
  const { result } = renderPresentation(
    vi.fn().mockRejectedValue(new Error('Offline'))
  );
  await act(async () => {
    result.current.navigate('/notes/one');
  });
  expect(result.current.presented).toMatchObject({
    location: { pathname: '/notes/one' },
    animateWindow: false,
  });
});

it('falls back to the loading UI on timeout and ignores a late response', async () => {
  vi.useFakeTimers();
  const opening = Promise.withResolvers<void>();
  const { result } = renderPresentation(() => opening.promise);

  act(() => result.current.navigate('/notes/one'));
  await act(async () => vi.advanceTimersByTimeAsync(8_000));
  expect(result.current.presented).toMatchObject({
    location: { pathname: '/notes/one' },
    animateWindow: false,
  });

  await act(async () => opening.resolve());
  expect(result.current.presented.animateWindow).toBe(false);
});

it('ignores a window that finishes preparing after the user chooses another window', async () => {
  const first = Promise.withResolvers<void>();
  const second = Promise.withResolvers<void>();
  const prepare = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  const { result } = renderPresentation(prepare);

  act(() => result.current.navigate('/notes/one'));
  act(() => result.current.navigate('/notes/two'));
  await act(async () => first.resolve());
  expect(result.current.presented.location.pathname).toBe('/dashboard');
  await act(async () => second.resolve());
  expect(result.current.presented.location.pathname).toBe('/notes/two');
});

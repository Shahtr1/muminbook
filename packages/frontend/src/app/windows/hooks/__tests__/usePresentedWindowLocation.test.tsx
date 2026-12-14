import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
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

it('presents and animates the window while its content prepares', async () => {
  const opening = Promise.withResolvers<void>();
  const prepare = vi.fn(() => opening.promise);
  const { result } = renderPresentation(prepare);

  act(() => result.current.navigate('/notes/one'));
  expect(prepare).toHaveBeenCalledWith('/notes/one');
  expect(result.current.presented).toMatchObject({
    location: { pathname: '/notes/one' },
    preparingPath: '/notes/one',
    animateWindow: true,
  });

  await act(async () => opening.resolve());
  expect(result.current.presented.preparingPath).toBeUndefined();

  act(() => result.current.navigate('/notes/one?panel=right#text'));
  expect(prepare).toHaveBeenCalledOnce();
  expect(result.current.presented.location).toMatchObject({
    search: '?panel=right',
    hash: '#text',
  });
});

it('clears the opening state after a preparation failure', async () => {
  const { result } = renderPresentation(
    vi.fn().mockRejectedValue(new Error('Offline'))
  );
  await act(async () => {
    result.current.navigate('/notes/one');
  });
  expect(result.current.presented.location.pathname).toBe('/notes/one');
  expect(result.current.presented.preparingPath).toBeUndefined();
});

it('keeps a slow window visible until its content finishes loading', async () => {
  vi.useFakeTimers();
  try {
    const opening = Promise.withResolvers<void>();
    const { result } = renderPresentation(() => opening.promise);
    act(() => result.current.navigate('/notes/one'));
    await act(async () => vi.advanceTimersByTimeAsync(8_000));
    expect(result.current.presented).toMatchObject({
      location: { pathname: '/notes/one' },
      preparingPath: '/notes/one',
    });
    await act(async () => opening.resolve());
    expect(result.current.presented.preparingPath).toBeUndefined();
  } finally {
    vi.useRealTimers();
  }
});

it('ignores stale completions when the user switches or leaves a window', async () => {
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
  expect(result.current.presented.preparingPath).toBe('/notes/two');

  act(() => result.current.navigate('/dashboard?filter=recent#notes'));
  await act(async () => second.resolve());
  expect(result.current.presented.location.pathname).toBe('/dashboard');
  expect(result.current.presented.preparingPath).toBeUndefined();
});

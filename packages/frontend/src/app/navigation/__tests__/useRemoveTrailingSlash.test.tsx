import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { useRemoveTrailingSlash } from '../useRemoveTrailingSlash';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => mockNavigate,
}));

function renderAt(pathname: string) {
  return renderHook(useRemoveTrailingSlash, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
    ),
  });
}

describe('useRemoveTrailingSlash', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it.each(['/', '/dashboard', '/settings/profile'])(
    'leaves %s as-is',
    (pathname) => {
      renderAt(pathname);

      expect(mockNavigate).not.toHaveBeenCalled();
    }
  );

  it.each([
    ['/dashboard/', '/dashboard'],
    ['/library/my-files/documents/', '/library/my-files/documents'],
    ['/page//', '/page/'],
  ])('replaces %s with %s', (pathname, expected) => {
    renderAt(pathname);

    expect(mockNavigate).toHaveBeenCalledWith(expected, { replace: true });
  });
});

import { act, renderHook, waitFor } from '@testing-library/react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useExplorerHistory } from '../../routing/hooks/useExplorerHistory';

const root = '/library/my-files';
const study = `${root}/Study`;
const trash = '/library/trash';

function renderHistory() {
  return renderHook(
    () => ({
      history: useExplorerHistory(),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    { wrapper: BrowserRouter }
  );
}

describe('useExplorerHistory', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', root);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stops at the entry point and allows only one pending move', async () => {
    window.history.replaceState({ idx: 1, key: 'books' }, '', '/library/books');
    window.history.pushState({ idx: 2, key: 'files' }, '', root);
    const { result } = renderHistory();
    const go = vi.spyOn(window.history, 'go');

    expect(result.current.history.canGoBack).toBe(false);
    expect(result.current.history.canGoForward).toBe(false);
    act(() => result.current.history.move(-1));
    expect(go).not.toHaveBeenCalled();

    act(() => result.current.navigate(study));
    expect(result.current.history.canGoBack).toBe(true);
    act(() => {
      result.current.history.move(-1);
      result.current.history.move(-1);
    });
    expect(go).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.location.pathname).toBe(root));
    expect(result.current.history.canGoBack).toBe(false);
    expect(result.current.history.canGoForward).toBe(true);

    act(() => result.current.history.move(1));
    await waitFor(() => expect(result.current.location.pathname).toBe(study));
    expect(result.current.history.canGoForward).toBe(false);
  });

  it('keeps forward entries when replacing a search and clears them on a new visit', async () => {
    const { result } = renderHistory();
    act(() => result.current.navigate(study));
    act(() => result.current.navigate(trash));
    act(() => result.current.history.move(-1));
    await waitFor(() => expect(result.current.location.pathname).toBe(study));

    act(() => result.current.navigate(`${study}?q=Notes`, { replace: true }));
    expect(result.current.history.canGoForward).toBe(true);
    act(() => result.current.history.move(1));
    await waitFor(() => expect(result.current.location.pathname).toBe(trash));
    act(() => result.current.history.move(-1));
    await waitFor(() =>
      expect(result.current.location.search).toBe('?q=Notes')
    );

    act(() => result.current.navigate(`${root}/Archive`));
    expect(result.current.history.canGoForward).toBe(false);
  });

  it('keeps Back when two Explorer pushes arrive in one render', async () => {
    const { result } = renderHistory();
    act(() => {
      result.current.navigate(study);
      result.current.navigate(trash);
    });
    expect(result.current.history.canGoBack).toBe(true);
    act(() => result.current.history.move(-1));
    await waitFor(() => expect(result.current.location.pathname).toBe(study));
    expect(result.current.history.canGoForward).toBe(true);
  });

  it('ignores an arrow click from a view that is still showing an older entry', () => {
    const { result } = renderHistory();
    act(() => result.current.navigate(study));
    const go = vi.spyOn(window.history, 'go');
    window.history.pushState({ idx: 2, key: 'books' }, '', '/library/books');

    act(() => result.current.history.move(-1));
    expect(go).not.toHaveBeenCalled();
  });
});

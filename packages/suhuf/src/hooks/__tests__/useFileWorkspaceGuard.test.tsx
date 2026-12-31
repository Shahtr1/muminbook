import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ModalContext } from '@muminbook/web/ui/modals/ModalContext';
import { getFileWorkspace } from '../../services/suhuf.service';
import { useFileWorkspaceGuard } from '../useFileWorkspaceGuard';

const { error } = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock('../../services/suhuf.service', () => ({ getFileWorkspace: vi.fn() }));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error }),
}));
const confirm = vi.fn();
const navigate = vi.fn();
const open = vi.fn();
const file = { _id: 'file-1', name: 'Study notes' };
const wrapper = ({ children }: { children: ReactNode }) => (
  <ModalContext.Provider value={{ confirm }}>{children}</ModalContext.Provider>
);
beforeEach(() => {
  vi.resetAllMocks();
});

it.each([null, { suhufId: 'current', title: 'Current' }])(
  'opens unclaimed files or files already in this workspace (%j)',
  async (owner) => {
    vi.mocked(getFileWorkspace).mockResolvedValue(owner);
    const { result } = renderHook(
      () => useFileWorkspaceGuard('current', navigate),
      { wrapper }
    );
    await act(async () => result.current(file, open));
    expect(open).toHaveBeenCalledOnce();
    expect(confirm).not.toHaveBeenCalled();
  }
);

it.each([true, false])(
  'offers the owning workspace and honours the confirmation (%s)',
  async (accepted) => {
    vi.mocked(getFileWorkspace).mockResolvedValue({
      suhufId: 'other',
      title: 'Arabic study',
    });
    confirm.mockResolvedValue(accepted);
    const { result } = renderHook(
      () => useFileWorkspaceGuard('current', navigate),
      { wrapper }
    );
    await act(async () => result.current(file, open));
    expect(open).not.toHaveBeenCalled();
    expect(confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        yesLabel: 'Go to Suhuf',
        body: expect.stringContaining('Arabic study'),
      })
    );
    if (accepted)
      expect(navigate).toHaveBeenCalledWith('other', file._id, file.name);
    else expect(navigate).not.toHaveBeenCalled();
  }
);

it('does not treat lookup failures as an unclaimed file', async () => {
  const failure = new Error('Offline');
  vi.mocked(getFileWorkspace).mockRejectedValue(failure);
  const { result } = renderHook(
    () => useFileWorkspaceGuard('current', navigate),
    { wrapper }
  );
  await act(async () => result.current(file, open));
  expect(error).toHaveBeenCalledWith(failure);
  expect(open).not.toHaveBeenCalled();
});

it('ignores an old lookup after the user selects another file or leaves the workspace', async () => {
  let finish: (owner: null) => void = () => {};
  vi.mocked(getFileWorkspace)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      })
    )
    .mockResolvedValue(null);
  const { result, unmount } = renderHook(
    () => useFileWorkspaceGuard('current', navigate),
    { wrapper }
  );
  act(() => result.current(file, open));
  const openSecond = vi.fn();
  await act(async () => result.current({ ...file, _id: 'file-2' }, openSecond));
  unmount();
  await act(async () => finish(null));
  expect(openSecond).toHaveBeenCalledOnce();
  expect(open).not.toHaveBeenCalled();
});

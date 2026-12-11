import { act, render } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { useWindowTransition } from '../useWindowTransition';

function WindowFixture({
  animate,
  onLeave,
}: {
  animate: HTMLElement['animate'];
  onLeave: () => void;
}) {
  const navigate = useNavigate();
  const { frameRef, leaveWindow } = useWindowTransition(true);
  return (
    <div
      ref={(frame) => {
        frameRef.current = frame;
        if (frame) frame.animate = animate;
      }}
    >
      <button onClick={() => leaveWindow('close', onLeave)}>Close</button>
      <button onClick={() => navigate('/dashboard')}>Dashboard</button>
    </div>
  );
}

function renderWindow(reducedMotion = false) {
  const animate = vi.fn<HTMLElement['animate']>();
  const makeAnimation = () => ({
    cancel: vi.fn(),
    onfinish: null as (() => void) | null,
  });
  const entering = makeAnimation();
  const exiting = makeAnimation();
  const returning = makeAnimation();
  animate
    .mockReturnValueOnce(entering as unknown as Animation)
    .mockReturnValueOnce(exiting as unknown as Animation)
    .mockReturnValueOnce(returning as unknown as Animation);
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
  const onLeave = vi.fn();
  const view = render(
    <MemoryRouter initialEntries={['/notes/one']}>
      <WindowFixture animate={animate} onLeave={onLeave} />
    </MemoryRouter>
  );
  return { view, animate, onLeave, entering, exiting };
}

afterEach(() => vi.unstubAllGlobals());

it('closes immediately for reduced motion', () => {
  const { view, animate, onLeave } = renderWindow(true);
  act(() => view.getByRole('button', { name: 'Close' }).click());
  expect(animate).not.toHaveBeenCalled();
  expect(onLeave).toHaveBeenCalledOnce();
});

it('waits for the close animation and ignores repeated close clicks', () => {
  const { view, animate, onLeave, entering, exiting } = renderWindow();
  expect(animate).toHaveBeenCalledOnce();
  const close = view.getByRole('button', { name: 'Close' });
  act(() => {
    close.click();
    close.click();
  });

  expect(entering.cancel).toHaveBeenCalledOnce();
  expect(animate).toHaveBeenCalledTimes(2);
  expect(onLeave).not.toHaveBeenCalled();
  act(() => exiting.onfinish?.());
  expect(onLeave).toHaveBeenCalledOnce();
});

it('ignores a stale close completion after navigation has replaced the animation', () => {
  const { view, onLeave, exiting } = renderWindow();
  act(() => view.getByRole('button', { name: 'Close' }).click());
  act(() => view.getByRole('button', { name: 'Dashboard' }).click());
  expect(exiting.cancel).toHaveBeenCalledOnce();
  act(() => exiting.onfinish?.());
  expect(onLeave).not.toHaveBeenCalled();
});

import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useWorkspacePaneSize } from '../useWorkspacePaneSize';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('switches to the vertical resize axis when a desktop split becomes stacked', () => {
  const observers: ResizeObserverCallback[] = [];
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        observers.push(callback);
      }
      observe() {}
      disconnect = disconnect;
    }
  );
  const width = vi
    .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    .mockReturnValue(900);
  const height = vi
    .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
    .mockReturnValue(400);
  function Split({ stacked }: { stacked: boolean }) {
    const [ref, size] = useWorkspacePaneSize(stacked ? 'height' : 'width');
    return (
      <div ref={ref}>
        <output>
          {size.width} × {size.height}
        </output>
      </div>
    );
  }
  const view = render(<Split stacked={false} />);
  expect(screen.getByRole('status')).toHaveTextContent('900 × 0');
  width.mockReturnValue(700);
  act(() => observers[0]([], {} as ResizeObserver));
  expect(screen.getByRole('status')).toHaveTextContent('700 × 0');
  view.rerender(<Split stacked />);
  expect(screen.getByRole('status')).toHaveTextContent('0 × 400');
  expect(disconnect).toHaveBeenCalledOnce();
  height.mockReturnValue(320);
  act(() => observers[1]([], {} as ResizeObserver));
  expect(screen.getByRole('status')).toHaveTextContent('0 × 320');
});

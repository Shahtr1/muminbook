import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useExplorerSidebarSections } from '../useExplorerSidebarSections';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('shares space when both lists are long and gives unused pinned space back to the folder tree', () => {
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
  let pinnedHeight = 50;
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
    function (this: HTMLElement) {
      switch (this.dataset.section) {
        case 'footer':
          return 38;
        case 'divider':
          return 2;
        case 'pinned':
          return pinnedHeight;
        case 'folders':
          return 180;
        default:
          return 0;
      }
    }
  );
  function Sidebar({ pinned }: { pinned: boolean }) {
    const sections = useExplorerSidebarSections(pinned);
    return (
      <div ref={sections.area}>
        {pinned && <div ref={sections.pinned} data-section="pinned" />}
        {pinned && <div ref={sections.divider} data-section="divider" />}
        <div ref={sections.folders} data-section="folders" />
        <div ref={sections.footer} data-section="footer" />
        <output>{JSON.stringify(sections.limits)}</output>
      </div>
    );
  }
  const view = render(<Sidebar pinned />);
  expect(screen.getByRole('status')).toHaveTextContent(
    '{"pinned":180,"folders":310}'
  );
  pinnedHeight = 180;
  act(() => observers[0]([], {} as ResizeObserver));
  expect(screen.getByRole('status')).toHaveTextContent(
    '{"pinned":180,"folders":180}'
  );
  view.rerender(<Sidebar pinned={false} />);
  expect(screen.getByRole('status')).toHaveTextContent(
    '{"pinned":182,"folders":362}'
  );
  expect(disconnect).toHaveBeenCalledOnce();
});

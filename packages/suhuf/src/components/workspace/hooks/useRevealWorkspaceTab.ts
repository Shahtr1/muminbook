import { useLayoutEffect, type RefObject } from 'react';

export function useRevealWorkspaceTab(
  tabList: RefObject<HTMLDivElement | null>,
  selectedId: string | undefined,
  revealRequest?: number
) {
  useLayoutEffect(() => {
    const list = tabList.current;
    if (!list || !selectedId) return;

    const revealSelected = () => {
      const tab = list.querySelector('[aria-selected="true"]');
      if (!tab) return;
      const viewport = list.getBoundingClientRect();
      const { left, right } = tab.getBoundingClientRect();
      if (left < viewport.left) list.scrollLeft += left - viewport.left;
      else if (right > viewport.right)
        list.scrollLeft += right - viewport.right;
    };

    revealSelected();
    const observer = new ResizeObserver(revealSelected);
    observer.observe(list);
    return () => observer.disconnect();
  }, [tabList, selectedId, revealRequest]);
}

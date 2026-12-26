import { useEffect, useEffectEvent, type RefObject } from 'react';
import type { Layout } from 'react-grid-layout';
import {
  dragControls,
  gridGap,
  moveDashboardCard,
  type DashboardColumns,
} from '../dashboardLayout';

export function useDashboardTouchDrag(
  container: RefObject<HTMLDivElement | null>,
  layout: Layout,
  cols: DashboardColumns,
  rowHeight: number,
  preview: (layout?: Layout, id?: string) => void,
  save: (layout: Layout) => void
) {
  const getLayout = useEffectEvent(() => layout);
  const updatePreview = useEffectEvent(preview);
  const commit = useEffectEvent(save);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let gesture:
      | {
          id: number;
          card: string;
          x: number;
          y: number;
          timer: number;
          active: boolean;
          next?: Layout;
        }
      | undefined;
    const clear = () => {
      if (!gesture) return;
      window.clearTimeout(gesture.timer);
      if (gesture.active) updatePreview();
      gesture = undefined;
    };
    const start = (event: TouchEvent) => {
      clear();
      const target = event.target;
      if (
        !(target instanceof Element) ||
        target.closest(dragControls) ||
        event.touches.length !== 1
      )
        return;
      const id = target.closest<HTMLElement>('[data-dashboard-card]')?.dataset
        .dashboardCard;
      const original = getLayout();
      const item = original.find(({ i }) => i === id);
      if (!item) return;
      // Delegate touch gestures here so a swipe can still scroll the page before the hold.
      event.stopPropagation();
      const touch = event.touches[0];
      gesture = {
        id: touch.identifier,
        card: item.i,
        x: touch.clientX,
        y: touch.clientY,
        active: false,
        timer: window.setTimeout(() => {
          if (!gesture) return;
          gesture.active = true;
          updatePreview(original, item.i);
        }, 330),
      };
      const gridStart = element.getBoundingClientRect();
      gestureMove = (x, y) => {
        const grid = element.getBoundingClientRect();
        const stride = (grid.width + gridGap) / cols;
        return moveDashboardCard(
          original,
          item.i,
          item.x + Math.round((x - grid.left + gridStart.left) / stride),
          item.y +
            Math.round((y - grid.top + gridStart.top) / (rowHeight + gridGap)),
          cols
        );
      };
    };
    let gestureMove: (x: number, y: number) => Layout;
    const move = (event: TouchEvent) => {
      if (!gesture) return;
      const touch = Array.from(event.touches).find(
        ({ identifier }) => identifier === gesture?.id
      );
      if (!touch || event.touches.length !== 1) return clear();
      const dx = touch.clientX - gesture.x;
      const dy = touch.clientY - gesture.y;
      if (!gesture.active) {
        if (Math.hypot(dx, dy) > 8) clear();
        return;
      }
      if (event.cancelable) event.preventDefault();
      gesture.next = gestureMove(dx, dy);
      updatePreview(gesture.next, gesture.card);
    };
    const end = (event: TouchEvent) => {
      if (
        !gesture ||
        !Array.from(event.changedTouches).some(
          ({ identifier }) => identifier === gesture?.id
        )
      )
        return;
      if (gesture.active && event.cancelable) event.preventDefault();
      if (gesture.next) commit(gesture.next);
      clear();
    };
    element.addEventListener('touchstart', start, { capture: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end, { passive: false });
    window.addEventListener('touchcancel', clear);
    return () => {
      clear();
      element.removeEventListener('touchstart', start, true);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', clear);
    };
  }, [cols, container, rowHeight]);
}

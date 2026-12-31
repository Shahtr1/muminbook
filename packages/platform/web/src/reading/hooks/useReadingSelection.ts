import { useEffect, useEffectEvent, type RefObject } from 'react';

export function useReadingSelection(
  root: RefObject<HTMLElement | null>,
  enabled: boolean,
  onSelect: (range: Range) => void
) {
  const report = useEffectEvent((range: Range) => onSelect(range));
  useEffect(() => {
    const element = root.current;
    if (!enabled || !element) return;
    let selecting = false;
    let changed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const settle = () => {
      clearTimeout(timer);
      if (selecting) return;
      timer = setTimeout(() => {
        changed = false;
        const selection = window.getSelection();
        if (
          !selection?.rangeCount ||
          selection.isCollapsed ||
          !selection.toString().trim()
        )
          return;
        const range = selection.getRangeAt(0);
        if (
          element.contains(range.startContainer) &&
          element.contains(range.endContainer)
        )
          report(range);
      }, 120);
    };
    const start = () => {
      selecting = true;
      changed = false;
      clearTimeout(timer);
    };
    const finish = () => {
      if (!selecting) return;
      selecting = false;
      if (changed) settle();
    };
    const selected = () => {
      changed = true;
      settle();
    };
    element.addEventListener('pointerdown', start);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
    document.addEventListener('selectionchange', selected);
    return () => {
      clearTimeout(timer);
      element.removeEventListener('pointerdown', start);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      document.removeEventListener('selectionchange', selected);
    };
  }, [enabled, root]);
}

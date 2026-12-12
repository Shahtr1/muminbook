import { useLayoutEffect, useRef, useState } from 'react';

export function useExplorerSidebarSections(hasPinned: boolean) {
  const area = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const divider = useRef<HTMLDivElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const folders = useRef<HTMLDivElement>(null);
  const [limits, setLimits] = useState<{ pinned: number; folders: number }>();

  useLayoutEffect(() => {
    const measure = () => {
      if (!area.current || !footer.current || !folders.current) return;

      const available = Math.max(
        0,
        area.current.clientHeight -
          footer.current.offsetHeight -
          (divider.current?.offsetHeight ?? 0)
      );
      const half = available / 2;
      const next = {
        pinned: available - Math.min(half, folders.current.offsetHeight),
        folders: available - Math.min(half, pinned.current?.offsetHeight ?? 0),
      };
      setLimits((current) =>
        current?.pinned === next.pinned && current.folders === next.folders
          ? current
          : next
      );
    };

    const observer = new ResizeObserver(measure);
    for (const ref of [area, footer, divider, pinned, folders]) {
      if (ref.current) observer.observe(ref.current);
    }
    measure();
    return () => observer.disconnect();
  }, [hasPinned]);

  return { area, footer, divider, pinned, folders, limits };
}

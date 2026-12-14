import { useLayoutEffect, useRef, useState } from 'react';

export function useWorkspacePaneSize(axis?: 'width' | 'height') {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const width = axis === 'height' ? 0 : element.clientWidth;
      const height = axis === 'width' ? 0 : element.clientHeight;
      setSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [axis]);

  return [ref, size] as const;
}

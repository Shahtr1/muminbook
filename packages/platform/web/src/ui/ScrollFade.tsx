import { Box, type BoxProps } from '@chakra-ui/react';
import { useLayoutEffect, useRef, useState } from 'react';

type ScrollEdge = 'top' | 'bottom' | 'left' | 'right';
type FadeLength = number | string;

export type ScrollFadeProps = BoxProps & {
  edges?: readonly ScrollEdge[];
  fadeSize?: FadeLength | Partial<Record<ScrollEdge, FadeLength>>;
  viewportProps?: BoxProps;
  contentProps?: BoxProps;
};

const defaultEdges: readonly ScrollEdge[] = ['top', 'bottom'];
const defaultSize = 16;

export function ScrollFade({
  children,
  edges = defaultEdges,
  fadeSize = defaultSize,
  viewportProps,
  contentProps,
  ...props
}: ScrollFadeProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [hiddenEdges, setHiddenEdges] = useState('');

  useLayoutEffect(() => {
    const scroller = viewport.current;
    const inner = content.current;
    if (!scroller || !inner) return;

    const measure = () => {
      const {
        scrollTop,
        scrollHeight,
        clientHeight,
        scrollWidth,
        clientWidth,
      } = scroller;
      const horizontalRange = scrollWidth - clientWidth;
      const rtl = getComputedStyle(scroller).direction === 'rtl';
      const left = rtl
        ? horizontalRange + scroller.scrollLeft
        : scroller.scrollLeft;
      const hidden = [
        scrollTop > 1 && 'top',
        scrollHeight - clientHeight - scrollTop > 1 && 'bottom',
        left > 1 && 'left',
        horizontalRange - left > 1 && 'right',
      ].filter(Boolean);
      setHiddenEdges(hidden.join(' '));
    };

    measure();
    scroller.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    observer.observe(inner);
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', measure);
    };
  }, []);

  const fadedEdges = edges.filter((edge) =>
    hiddenEdges.split(' ').includes(edge)
  );
  const gradient = (start: ScrollEdge, end: ScrollEdge) => {
    const hasStart = fadedEdges.includes(start);
    const hasEnd = fadedEdges.includes(end);
    if (!hasStart && !hasEnd) return;

    const size = (edge: ScrollEdge) => {
      const length =
        typeof fadeSize === 'object'
          ? (fadeSize[edge] ?? defaultSize)
          : fadeSize;
      return `min(${typeof length === 'number' ? `${length}px` : length}, 50%)`;
    };
    return `linear-gradient(to ${end}, ${hasStart ? 'transparent' : 'black'}, black ${hasStart ? size(start) : '0%'}, black calc(100% - ${hasEnd ? size(end) : '0%'}), ${hasEnd ? 'transparent' : 'black'})`;
  };
  const mask = [gradient('top', 'bottom'), gradient('left', 'right')]
    .filter(Boolean)
    .join(', ');
  const horizontal = edges.includes('left') || edges.includes('right');

  return (
    <Box display="flex" minW={0} minH={0} {...props}>
      <Box
        flex="1"
        minW={0}
        minH={0}
        overflow="auto"
        {...viewportProps}
        ref={viewport}
        data-scroll-fade={fadedEdges.join(' ')}
        maskImage={mask || undefined}
        maskComposite="intersect"
      >
        <Box
          display="flow-root"
          w={horizontal ? 'max-content' : '100%'}
          minW="100%"
          {...contentProps}
          ref={content}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}

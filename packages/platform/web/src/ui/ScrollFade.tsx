import { Box, type BoxProps } from '@chakra-ui/react';
import { useLayoutEffect, useRef, useState } from 'react';

type ScrollEdge = 'top' | 'bottom' | 'left' | 'right';
type FadeLength = number | string;

export type ScrollFadeProps = BoxProps & {
  edges?: readonly ScrollEdge[];
  fadeSize?: FadeLength | Partial<Record<ScrollEdge, FadeLength>>;
  viewportProps?: BoxProps;
  contentProps?: BoxProps;
  scrollElement?: HTMLElement | null;
};

const defaultEdges: readonly ScrollEdge[] = ['top', 'bottom'];
const defaultSize = 16;

export function ScrollFade({
  children,
  edges = defaultEdges,
  fadeSize = defaultSize,
  viewportProps,
  contentProps,
  scrollElement,
  ...props
}: ScrollFadeProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [hiddenEdges, setHiddenEdges] = useState('');
  const [horizontalScrollbarHeight, setHorizontalScrollbarHeight] = useState(0);
  const horizontal = edges.includes('left') || edges.includes('right');

  useLayoutEffect(() => {
    const scroller =
      scrollElement === undefined ? viewport.current : scrollElement;
    const inner = content.current;
    if (!scroller) {
      setHiddenEdges('');
      setHorizontalScrollbarHeight(0);
      return;
    }

    const measure = () => {
      const {
        scrollTop,
        scrollHeight,
        clientHeight,
        scrollWidth,
        clientWidth,
      } = scroller;
      const horizontalRange = scrollWidth - clientWidth;
      const rtl = horizontal && getComputedStyle(scroller).direction === 'rtl';
      const left = rtl
        ? horizontalRange + scroller.scrollLeft
        : scroller.scrollLeft;
      const hidden = [
        scrollTop > 1 && 'top',
        scrollHeight - clientHeight - scrollTop > 1 && 'bottom',
        horizontal && left > 1 && 'left',
        horizontal && horizontalRange - left > 1 && 'right',
      ].filter(Boolean);
      setHiddenEdges(hidden.join(' '));
    };
    const measureSize = () => {
      measure();
      if (
        scrollElement !== undefined ||
        scroller.scrollWidth <= scroller.clientWidth + 1
      ) {
        setHorizontalScrollbarHeight(0);
        return;
      }
      const style = getComputedStyle(scroller);
      setHorizontalScrollbarHeight(
        Math.max(
          0,
          scroller.offsetHeight -
            scroller.clientHeight -
            parseFloat(style.borderTopWidth) -
            parseFloat(style.borderBottomWidth)
        )
      );
    };

    let frame = 0;
    let needsResize = false;
    const schedule = (resize: boolean) => {
      needsResize ||= resize;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (needsResize) {
          needsResize = false;
          measureSize();
        } else {
          measure();
        }
      });
    };
    const onScroll = () => schedule(false);
    const onResize = () => schedule(true);
    measureSize();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    const observer = new ResizeObserver(onResize);
    observer.observe(scroller);
    if (inner) observer.observe(inner);
    const mutations = scrollElement && new MutationObserver(onResize);
    mutations?.observe(scroller, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style'],
    });
    return () => {
      mutations?.disconnect();
      observer.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [horizontal, scrollElement]);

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
    const startStops = `${hasStart ? 'transparent' : 'black'}, black ${hasStart ? size(start) : '0%'}`;
    if (end === 'bottom' && hasEnd && horizontalScrollbarHeight > 0) {
      // Fade the content down to the scrollbar, then keep the track visible.
      const trackStart = `calc(100% - ${horizontalScrollbarHeight}px)`;
      return `linear-gradient(to bottom, ${startStops}, black calc(${trackStart} - ${size(end)}), transparent ${trackStart}, black ${trackStart})`;
    }
    return `linear-gradient(to ${end}, ${startStops}, black calc(100% - ${hasEnd ? size(end) : '0%'}), ${hasEnd ? 'transparent' : 'black'})`;
  };
  const mask = [gradient('top', 'bottom'), gradient('left', 'right')]
    .filter(Boolean)
    .join(', ');

  return (
    <Box display="flex" minW={0} minH={0} {...props}>
      <Box
        flex="1"
        minW={0}
        minH={0}
        overflow={scrollElement === undefined ? 'auto' : 'hidden'}
        {...viewportProps}
        ref={viewport}
        data-scroll-fade={fadedEdges.join(' ')}
        maskImage={mask || undefined}
        maskComposite="intersect"
      >
        {scrollElement !== undefined ? (
          children
        ) : (
          <Box
            display="flow-root"
            w={horizontal ? 'max-content' : '100%'}
            minW="100%"
            {...contentProps}
            ref={content}
          >
            {children}
          </Box>
        )}
      </Box>
    </Box>
  );
}

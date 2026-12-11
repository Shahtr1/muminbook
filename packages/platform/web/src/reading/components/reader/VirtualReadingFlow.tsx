import { Box, type BoxProps } from '@chakra-ui/react';
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  layoutReadingLines,
  type ReadingFlowItem,
  type ReadingFlowMode,
  type ReadingLayoutMetrics,
  type ReadingLine,
} from './readingFlowLayout';

export type ReadingFlowViewport = {
  viewport?: HTMLDivElement;
  onNearEnd?: () => void;
  prefetchDistance?: number;
};

type Layout = {
  items: ReadingFlowItem[];
  lines: ReadingLine[];
  metrics: ReadingLayoutMetrics;
  lineHeight: number;
  mode: ReadingFlowMode;
};

type ScrollAnchor = { id: string; word?: number; offset: number };

function getFontMetrics(font: string, wordSpacing: number) {
  const context = font
    ? document.createElement('canvas').getContext('2d')
    : null;
  if (context) context.font = font;
  const widths = new Map<string, number>();
  const measure = (word: string) => {
    const cached = widths.get(word);
    if (cached !== undefined) return cached;
    const measured = context?.measureText(word).width ?? 0;
    widths.set(word, measured);
    return measured;
  };

  return {
    measure,
    spaceWidth: measure(' ') + wordSpacing,
    nonBreakingSpaceWidth: measure('\u00a0') + wordSpacing,
  };
}

function getScrollAnchor(
  layout: Layout,
  top: number
): ScrollAnchor | undefined {
  const line = layout.lines[Math.floor(top / layout.lineHeight)];
  if (!line) return;
  const offset = top % layout.lineHeight;
  if (line.kind === 'block') return { id: layout.items[line.item].id, offset };
  const first = line.fragments[0];
  return {
    id: layout.items[first.item].id,
    word: first.firstWord,
    offset,
  };
}

function findAnchorLine(
  { items, lines }: Layout,
  anchor: ScrollAnchor,
  index: number
) {
  const item = items.findIndex((entry) => entry.id === anchor.id);
  const { word } = anchor;
  const matches = (candidate: ReadingLine | undefined) =>
    candidate?.kind === 'block'
      ? candidate.item === item && word === undefined
      : word !== undefined &&
        candidate?.fragments.some(
          (fragment) =>
            fragment.item === item &&
            fragment.firstWord <= word &&
            fragment.lastWord >= word
        );
  return matches(lines[index]) ? index : lines.findIndex(matches);
}
export function VirtualReadingFlow({
  items,
  mode,
  viewport,
  onNearEnd,
  prefetchDistance = 0,
  lineHeight,
  ...styles
}: Omit<BoxProps, 'lineHeight'> &
  ReadingFlowViewport & {
    items: ReadingFlowItem[];
    mode: ReadingFlowMode;
    lineHeight: number;
  }) {
  const flowRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({
    width: 0,
    height: 0,
    font: '',
    wordSpacing: 0,
  });
  const [scrollTop, setScrollTop] = useState(0);
  const lastScrollTop = useRef(0);
  const scrollAnchor = useRef<ScrollAnchor>(undefined);
  const lastLayout = useRef<Layout>(undefined);

  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow || !viewport) return;
    let active = true;
    let revision = 0;

    function readSize() {
      if (!flow || !viewport) return;
      const { fontStyle, fontWeight, fontSize, fontFamily, wordSpacing } =
        getComputedStyle(flow);
      const font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
      const request = ++revision;
      const commit = () => {
        if (!active || request !== revision) return;
        const width = flow.clientWidth;
        const height = viewport.clientHeight;
        const spacing = Number.parseFloat(wordSpacing) || 0;
        setSize((previous) =>
          previous.width === width &&
          previous.height === height &&
          previous.font === font &&
          previous.wordSpacing === spacing
            ? previous
            : { width, height, font, wordSpacing: spacing }
        );
      };
      const fonts = document.fonts;
      if (fonts && fontSize && !fonts.check(font)) {
        void fonts.load(font).then(commit, commit);
      } else {
        commit();
      }
    }

    const handleScroll = () => {
      const top = viewport.scrollTop;
      if (lastScrollTop.current !== top) {
        scrollAnchor.current = undefined;
        lastScrollTop.current = top;
        setScrollTop(top);
      }
    };
    const observer = new ResizeObserver(readSize);
    observer.observe(flow);
    observer.observe(viewport);
    viewport.addEventListener('scroll', handleScroll, {
      passive: true,
    });
    // A breakpoint can change typography without changing the panel width.
    window.addEventListener('resize', readSize);
    readSize();
    handleScroll();
    return () => {
      active = false;
      observer.disconnect();
      viewport.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', readSize);
    };
  }, [viewport, lineHeight]);

  const { width, height, font, wordSpacing } = size;
  const isMeasured = width > 0 || !viewport;
  const fontMetrics = useMemo(
    () => getFontMetrics(font, wordSpacing),
    [font, wordSpacing]
  );
  const metrics = useMemo(
    () => ({ ...fontMetrics, width: width ? width - 1 : Infinity }),
    [fontMetrics, width]
  );
  const layout = useMemo(() => {
    const previous = lastLayout.current;
    const reusable = previous?.metrics === metrics && previous.mode === mode;
    const lines = isMeasured
      ? layoutReadingLines(
          items,
          mode,
          metrics,
          reusable ? previous : undefined
        )
      : [];
    return { items, lines, metrics, mode, lineHeight };
  }, [isMeasured, items, metrics, mode, lineHeight]);

  useLayoutEffect(() => {
    const previous = lastLayout.current;
    lastLayout.current = layout;
    if (!previous || previous === layout || !viewport) return;
    const top = lastScrollTop.current;
    // A resize can change the width and font in separate renders. Keep the
    // original word until the user scrolls again.
    const anchor = (scrollAnchor.current ??= getScrollAnchor(previous, top));
    if (!anchor) return;
    const index = findAnchorLine(
      layout,
      anchor,
      Math.floor(top / layout.lineHeight)
    );
    if (index < 0) return;

    const nextTop =
      index * lineHeight + Math.min(anchor.offset, lineHeight - 1);
    if (nextTop !== viewport.scrollTop) {
      viewport.scrollTop = nextTop;
      lastScrollTop.current = viewport.scrollTop;
      setScrollTop(viewport.scrollTop);
    }
  }, [layout, lineHeight, viewport]);

  useEffect(() => {
    if (
      isMeasured &&
      height > 0 &&
      layout.lines.length * lineHeight - scrollTop - height <= prefetchDistance
    ) {
      onNearEnd?.();
    }
  }, [
    isMeasured,
    height,
    layout,
    lineHeight,
    scrollTop,
    prefetchDistance,
    onNearEnd,
  ]);

  const { lines } = layout;
  const overscan = Math.max(4, Math.ceil(height / lineHeight));
  const start = Math.max(
    0,
    Math.min(lines.length, Math.floor(scrollTop / lineHeight) - overscan)
  );
  const end = Math.min(
    lines.length,
    Math.ceil((scrollTop + height) / lineHeight) + overscan
  );

  return (
    <Box
      {...styles}
      lineHeight={`${lineHeight}px`}
      ref={flowRef}
      flexShrink={0}
    >
      <div aria-hidden="true" style={{ height: start * lineHeight }} />
      {lines.slice(start, end).map((line, offset) => {
        if (line.kind === 'block') {
          const item = items[line.item];
          return (
            <div key={item.id} style={{ height: lineHeight }}>
              {item.kind === 'block' && item.content}
            </div>
          );
        }
        return (
          <div
            data-reading-line=""
            key={start + offset}
            style={{
              height: lineHeight,
              whiteSpace: 'pre',
              textAlign: line.centered ? 'center' : undefined,
            }}
          >
            {line.fragments.map((fragment, index) => {
              const item = items[fragment.item];
              return (
                <Fragment key={item.id}>
                  {index > 0 && ' '}
                  <span data-reading-text="">{fragment.text}</span>
                  {fragment.endsItem && item.kind === 'text' && item.marker && (
                    <>
                      {'\u00a0'}
                      {item.marker.content}
                    </>
                  )}
                </Fragment>
              );
            })}
          </div>
        );
      })}
      <div
        aria-hidden="true"
        style={{ height: (lines.length - end) * lineHeight }}
      />
    </Box>
  );
}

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
  initialPosition?: ReadingScrollPosition;
  onPositionChange?: (position: ReadingScrollPosition) => void;
  hasMore?: boolean;
};

type Layout = {
  items: ReadingFlowItem[];
  lines: ReadingLine[];
  metrics: ReadingLayoutMetrics;
  lineHeight: number;
  mode: ReadingFlowMode;
};

const readingInlineInset = 4;

export type ReadingScrollPosition = {
  id: string;
  word?: number;
  offset: number;
};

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
): ReadingScrollPosition | undefined {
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
  anchor: ReadingScrollPosition,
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
  initialPosition,
  onPositionChange,
  hasMore,
  prefetchDistance = 0,
  selectWholeItems = false,
  lineHeight,
  ...styles
}: Omit<BoxProps, 'lineHeight'> &
  ReadingFlowViewport & {
    items: ReadingFlowItem[];
    mode: ReadingFlowMode;
    lineHeight: number;
    selectWholeItems?: boolean;
  }) {
  const flowRef = useRef<HTMLDivElement>(null);
  const tailRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({
    width: 0,
    height: 0,
    font: '',
    wordSpacing: 0,
  });
  const [firstVisibleLine, setFirstVisibleLine] = useState(0);
  const [hoveredAyah, setHoveredAyah] = useState<string>();
  const lastScrollTop = useRef(0);
  const pendingRestore = useRef(initialPosition);
  const scrollAnchor = useRef<ReadingScrollPosition>(undefined);
  const lastLayout = useRef<Layout>(undefined);
  const measuredRuns = useRef(
    new WeakMap<HTMLSpanElement, { line: ReadingLine; available: number }>()
  );
  const laidOutViewport = useRef({ width: 0, height: 0 });
  const reportPosition = useRef(onPositionChange);
  useLayoutEffect(() => {
    reportPosition.current = onPositionChange;
  }, [onPositionChange]);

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
        if (!width || !height) return;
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
      if (
        pendingRestore.current ||
        flow.clientWidth !== laidOutViewport.current.width ||
        viewport.clientHeight !== laidOutViewport.current.height
      )
        return;
      const top = viewport.scrollTop;
      if (lastScrollTop.current !== top) {
        if (
          tailRef.current &&
          top + viewport.clientHeight <=
            (lastLayout.current?.lines.length ?? 0) * lineHeight
        ) {
          tailRef.current.style.height = '0px';
        }
        scrollAnchor.current =
          lastLayout.current && getScrollAnchor(lastLayout.current, top);
        if (scrollAnchor.current)
          reportPosition.current?.(scrollAnchor.current);
        const previousLine = Math.floor(lastScrollTop.current / lineHeight);
        lastScrollTop.current = top;
        const nextLine = Math.floor(top / lineHeight);
        if (previousLine !== nextLine) setFirstVisibleLine(nextLine);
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
    () => ({
      ...fontMetrics,
      width: width ? Math.max(1, width - readingInlineInset * 2 - 1) : Infinity,
    }),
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
    if (!viewport || !width || !height || !layout.lines.length) return;
    const previousSize = laidOutViewport.current;
    laidOutViewport.current = { width, height };
    // A resize can change the width and font in separate renders. Keep the
    // original word until the user scrolls again.
    const restoring = pendingRestore.current;
    const currentLine = Math.floor(viewport.scrollTop / lineHeight);
    if (
      !restoring &&
      previous?.lineHeight === lineHeight &&
      previousSize.width === width &&
      previousSize.height === height &&
      (previous === layout ||
        previous.lines[currentLine] === layout.lines[currentLine])
    ) {
      // Fetch status changes and appended pages leave the visible line in place.
      // Writing scrollTop here can interrupt the browser's in-progress scroll.
      return;
    }
    const top = lastScrollTop.current;
    const anchor =
      restoring ??
      (scrollAnchor.current ??= previous && getScrollAnchor(previous, top));
    if (!anchor) return;
    const legacy = anchor.id === 'legacy-offset';
    const index = legacy
      ? -1
      : findAnchorLine(layout, anchor, Math.floor(top / lineHeight));
    const nextTop = legacy
      ? anchor.offset
      : index * lineHeight + Math.min(anchor.offset, lineHeight - 1);
    const maxTop = layout.lines.length * lineHeight - height;
    if ((index < 0 && !legacy) || (restoring && nextTop > maxTop)) {
      if (restoring && hasMore) {
        onNearEnd?.();
        return;
      }
      if (!legacy && index < 0) {
        pendingRestore.current = undefined;
        return;
      }
    }
    pendingRestore.current = undefined;
    scrollAnchor.current = legacy ? getScrollAnchor(layout, nextTop) : anchor;
    // When a taller pane reaches the end of the text, leave room below the
    // final line so increasing the viewport cannot push the passage upward.
    if (tailRef.current && !legacy && nextTop > 0) {
      tailRef.current.style.height = `${Math.max(0, Math.ceil(nextTop - maxTop))}px`;
    }
    if (nextTop !== viewport.scrollTop) viewport.scrollTop = nextTop;
    lastScrollTop.current = viewport.scrollTop;
    setFirstVisibleLine(Math.floor(viewport.scrollTop / lineHeight));
  }, [layout, lineHeight, viewport, width, height, hasMore, onNearEnd]);

  useEffect(() => {
    if (
      isMeasured &&
      height > 0 &&
      layout.lines.length * lineHeight - lastScrollTop.current - height <=
        Math.max(prefetchDistance, height * 2)
    ) {
      onNearEnd?.();
    }
  }, [
    isMeasured,
    height,
    layout,
    lineHeight,
    firstVisibleLine,
    prefetchDistance,
    onNearEnd,
  ]);

  const { lines } = layout;
  const overscan = Math.max(4, Math.ceil(height / lineHeight));
  let start = Math.max(0, Math.min(lines.length, firstVisibleLine - overscan));
  let end = Math.min(
    lines.length,
    firstVisibleLine + Math.ceil(height / lineHeight) + overscan + 1
  );

  if (selectWholeItems && start < end) {
    // Keep the entire ayah mounted when one of its wrapped parts is visible.
    const first = lines[start];
    const last = lines[end - 1];
    if (first.kind === 'text') {
      const item = first.fragments[0].item;
      while (start > 0) {
        const previous = lines[start - 1];
        if (
          previous.kind !== 'text' ||
          previous.fragments.at(-1)?.item !== item
        )
          break;
        start--;
      }
    }
    if (last.kind === 'text') {
      const item = last.fragments.at(-1)?.item;
      while (end < lines.length) {
        const next = lines[end];
        if (next.kind !== 'text' || next.fragments[0].item !== item) break;
        end++;
      }
    }
  }

  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow || !width) return;
    const available = Math.max(1, flow.clientWidth - readingInlineInset * 2);
    const runs = flow.querySelectorAll<HTMLSpanElement>('[data-reading-run]');
    const measures: { run: HTMLSpanElement; scale: number }[] = [];
    let runIndex = 0;
    // Read sizes before writing transforms. Glyph shaping and an unbreakable
    // word can make the rendered line wider than the canvas estimate.
    for (const line of layout.lines.slice(start, end)) {
      if (line.kind !== 'text') continue;
      const run = runs[runIndex++];
      const measured = measuredRuns.current.get(run);
      if (measured?.line === line && measured.available === available) continue;
      measuredRuns.current.set(run, { line, available });
      measures.push({
        run,
        scale: Math.min(1, available / Math.max(1, run.offsetWidth)),
      });
    }
    for (const { run, scale } of measures)
      run.style.transform = scale < 1 ? `scale(${scale})` : '';
  }, [layout, width, start, end]);

  function ayahFromTarget(target: EventTarget | null) {
    return target instanceof Element
      ? target.closest<HTMLElement>('[data-reading-ayah]')?.dataset.readingAyah
      : undefined;
  }

  return (
    <Box
      {...styles}
      lineHeight={`${lineHeight}px`}
      px={`${readingInlineInset}px`}
      overflowX="clip"
      ref={flowRef}
      flexShrink={0}
      onPointerOver={
        selectWholeItems
          ? (event) => setHoveredAyah(ayahFromTarget(event.target))
          : undefined
      }
      onPointerLeave={
        selectWholeItems ? () => setHoveredAyah(undefined) : undefined
      }
      onClick={
        selectWholeItems
          ? (event) => {
              const ayah = ayahFromTarget(event.target);
              const selection = window.getSelection();
              if (!ayah || !selection?.isCollapsed) return;
              const parts = event.currentTarget.querySelectorAll(
                `[data-reading-ayah="${CSS.escape(ayah)}"] > [data-reading-text]`
              );
              const first = parts[0];
              const last = parts[parts.length - 1];
              if (first && last)
                selection.setBaseAndExtent(
                  first,
                  0,
                  last,
                  last.childNodes.length
                );
            }
          : undefined
      }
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
              display: 'flex',
              justifyContent: line.centered ? 'center' : undefined,
            }}
          >
            <span
              data-reading-run=""
              style={{
                flexShrink: 0,
                whiteSpace: 'pre',
                transformOrigin: line.centered
                  ? 'center'
                  : styles.dir === 'rtl'
                    ? 'right center'
                    : 'left center',
              }}
            >
              {line.fragments.map((fragment, index) => {
                const item = items[fragment.item];
                const ayah =
                  selectWholeItems && item.kind === 'text' && item.marker
                    ? item.id
                    : undefined;
                return (
                  <Fragment key={item.id}>
                    {index > 0 && ' '}
                    <span
                      data-reading-ayah={ayah}
                      data-highlighted={
                        ayah && ayah === hoveredAyah ? '' : undefined
                      }
                    >
                      <span data-reading-text="">{fragment.text}</span>
                      {fragment.endsItem &&
                        item.kind === 'text' &&
                        item.marker && (
                          <>
                            {'\u00a0'}
                            {item.marker.content}
                          </>
                        )}
                    </span>
                  </Fragment>
                );
              })}
            </span>
          </div>
        );
      })}
      <div
        aria-hidden="true"
        style={{ height: (lines.length - end) * lineHeight }}
      />
      <div aria-hidden="true" ref={tailRef} />
    </Box>
  );
}

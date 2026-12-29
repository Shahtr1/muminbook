import { Box, type BoxProps } from '@chakra-ui/react';
import type { QuranPassage } from '@muminbook/core';
import { Tooltip } from '../../../ui/tooltip';
import {
  Fragment,
  memo,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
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
  onNearStart?: () => boolean;
  onNearEnd?: () => void;
  prefetchDistance?: number;
  initialPosition?: ReadingScrollPosition;
  initialUuid?: number;
  recordInitialPosition?: boolean;
  onPositionChange?: (position: ReadingScrollPosition) => void;
  onPassageChange?: (passage: QuranPassage) => void;
  onPassageSelect?: (passage: QuranPassage) => void;
  selectedPassageUuid?: number;
  selectWholeItems?: boolean;
  hasMore?: boolean;
};

type Layout = {
  items: ReadingFlowItem[];
  itemIndexes: Map<string, number>;
  lines: ReadingLine[];
  metrics: ReadingLayoutMetrics;
  offsets: number[];
  mode: ReadingFlowMode;
};

const readingInlineInset = 4;

function lineAt(offsets: number[], top: number) {
  let first = 0;
  let last = Math.max(0, offsets.length - 2);
  while (first < last) {
    const middle = Math.ceil((first + last) / 2);
    if (offsets[middle] <= top) first = middle;
    else last = middle - 1;
  }
  return first;
}

function renderWindowLine(top: number, height: number, offsets: number[]) {
  // Move the window in half-viewport steps while the overscan covers both edges.
  const step = Math.max(1, height / 2);
  return lineAt(offsets, Math.floor(top / step) * step);
}

export type ReadingScrollPosition = {
  id: string;
  uuid?: number;
  word?: number;
  offset: number;
};

function getFontMetrics(font: string, wordSpacing: number) {
  const context = font
    ? document.createElement('canvas').getContext('2d')
    : null;
  if (context) context.font = font;
  const widths = new Map<string, number>();
  const measure = (word: string, heading = false, fontScale = 1) => {
    const key = `${heading}:${fontScale}:${word}`;
    const cached = widths.get(key);
    if (cached !== undefined) return cached;
    if (context) {
      const parts = font.split(' ');
      if (heading) parts[1] = '600';
      if (fontScale !== 1)
        parts[2] = `${Number.parseFloat(parts[2]) * fontScale}px`;
      context.font = parts.join(' ');
    }
    const measured = context?.measureText(word).width ?? 0;
    widths.set(key, measured);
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
  const index = lineAt(layout.offsets, top);
  const line = layout.lines[index];
  if (!line) return;
  const offset = Math.min(
    top - layout.offsets[index],
    layout.offsets[index + 1] - layout.offsets[index] - 1
  );
  const first = line.kind === 'text' ? line.fragments[0] : undefined;
  const item = layout.items[line.kind === 'block' ? line.item : first!.item];
  return {
    id: item.id,
    ...(item.passage && { uuid: item.passage.uuid }),
    ...(first && { word: first.firstWord }),
    offset,
  };
}

function DivisionOpening({
  opening,
  focusable,
  direction,
  children,
}: {
  opening: NonNullable<Extract<ReadingFlowItem, { kind: 'text' }>['opening']>;
  focusable: boolean;
  direction: BoxProps['dir'];
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip
      content={opening.label}
      open={open}
      closeOnClick={false}
      onOpenChange={({ open }) => {
        setOpen(open);
      }}
    >
      <span
        dir={direction}
        data-reading-text=""
        data-reading-division={opening.label}
        tabIndex={focusable ? 0 : undefined}
        style={{ color: opening.color }}
        onPointerUp={(event) => {
          if (event.pointerType === 'touch') setOpen((value) => !value);
        }}
      >
        {children}
      </span>
    </Tooltip>
  );
}

const ReadingRow = memo(function ReadingRow({
  line,
  items,
  activeId,
  activeWord,
  selectedPassageUuid,
  direction,
  lineHeight,
  paragraphGap,
  leadingLabelWidth,
  blockHeight,
  rowShadow,
}: {
  line: ReadingLine;
  items: ReadingFlowItem[];
  activeId?: string;
  activeWord?: number;
  selectedPassageUuid?: number;
  direction: BoxProps['dir'];
  lineHeight: number;
  paragraphGap: number;
  leadingLabelWidth: number;
  blockHeight: number;
  rowShadow?: string;
}) {
  if (line.kind === 'block') {
    const item = items[line.item];
    return (
      <div
        data-reading-header=""
        style={{ height: blockHeight, boxShadow: rowShadow }}
      >
        {item.kind === 'block' && item.content}
      </div>
    );
  }
  return (
    <div
      data-reading-line=""
      style={{
        height: lineHeight + paragraphGap,
        paddingBlockEnd: paragraphGap,
        paddingInlineStart: leadingLabelWidth,
        position: 'relative',
        boxShadow: rowShadow,
        display: 'flex',
        alignItems: 'center',
        justifyContent: line.centered ? 'center' : undefined,
      }}
    >
      {leadingLabelWidth > 0 &&
        line.fragments.map(({ item: index, firstWord }) => {
          const item = items[index];
          return firstWord === 0 &&
            item.kind === 'text' &&
            item.leadingLabel ? (
            <span
              key={item.id}
              style={{
                position: 'absolute',
                insetInlineStart: 0,
                insetBlockStart: 0,
                height: lineHeight,
                width: leadingLabelWidth - Math.min(16, leadingLabelWidth / 2),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
              }}
            >
              {item.leadingLabel}
            </span>
          ) : null;
        })}
      <span
        data-reading-run=""
        style={{
          flexShrink: 0,
          whiteSpace: 'pre',
          transformOrigin: line.centered
            ? 'center'
            : direction === 'rtl'
              ? 'right center'
              : 'left center',
        }}
      >
        {line.fragments.map((fragment, index) => {
          const item = items[fragment.item];
          const active = activeId === item.id;
          const word = active ? activeWord : undefined;
          const text =
            active && word === undefined ? (
              <span data-reading-active-text="">{fragment.text}</span>
            ) : word !== undefined &&
              word >= fragment.firstWord &&
              word <= fragment.lastWord ? (
              fragment.text.split(' ').map((part, offset) => (
                <Fragment key={offset}>
                  {offset > 0 && ' '}
                  {offset + fragment.firstWord === word ? (
                    <span data-reading-active-text="">{part}</span>
                  ) : (
                    part
                  )}
                </Fragment>
              ))
            ) : (
              fragment.text
            );
          let offset = 0;
          const markedText =
            item.kind === 'text' && fragment.inlineMarkers ? (
              <>
                {fragment.inlineMarkers.map((marker) => {
                  const before = fragment.text.slice(offset, marker.offset);
                  offset = marker.offset;
                  return (
                    <Fragment key={marker.index}>
                      {before}
                      {item.inlineMarkers?.[marker.index].content}
                    </Fragment>
                  );
                })}
                {fragment.text.slice(offset)}
              </>
            ) : (
              text
            );
          const ayah =
            item.kind === 'text' && item.selectable ? item.id : undefined;
          return (
            <Fragment key={item.id}>
              {index > 0 && ' '}
              <span
                data-reading-ayah={ayah}
                data-reading-passage-uuid={item.passage?.uuid}
                data-reading-text-offset={
                  ayah ? fragment.textOffset : undefined
                }
                data-reading-selected-passage={
                  ayah &&
                  selectedPassageUuid !== undefined &&
                  item.passage?.uuid === selectedPassageUuid
                    ? ''
                    : undefined
                }
                data-reading-presentation={
                  item.kind === 'text' ? item.presentation : undefined
                }
                style={
                  item.kind === 'text'
                    ? {
                        fontWeight:
                          item.presentation === 'heading' ? 600 : undefined,
                        fontSize: item.fontScale
                          ? `${item.fontScale}em`
                          : undefined,
                      }
                    : undefined
                }
                dir={
                  item.kind === 'text' && item.presentation === 'arabic'
                    ? 'rtl'
                    : undefined
                }
              >
                {item.kind === 'text' && item.opening ? (
                  <DivisionOpening
                    opening={item.opening}
                    focusable={fragment.firstWord === 0}
                    direction={direction}
                  >
                    {markedText}
                  </DivisionOpening>
                ) : (
                  <span data-reading-text="">{markedText}</span>
                )}
                {fragment.endsItem && item.kind === 'text' && item.marker && (
                  <>
                    {'\u00a0'}
                    <span
                      data-reading-ayah-marker=""
                      style={{ userSelect: 'none' }}
                    >
                      {item.marker.content}
                    </span>
                  </>
                )}
              </span>
            </Fragment>
          );
        })}
      </span>
    </div>
  );
});

function markHoveredAyah(flow: HTMLElement, ayah?: string) {
  for (const part of flow.querySelectorAll(
    '[data-reading-ayah][data-highlighted]'
  ))
    part.removeAttribute('data-highlighted');
  if (ayah) {
    for (const part of flow.querySelectorAll(
      `[data-reading-ayah="${CSS.escape(ayah)}"]`
    ))
      part.setAttribute('data-highlighted', '');
  }
}

function isWholeAyahSelection(flow: HTMLElement, selection: Selection) {
  const getAyahId = (node: Node | null) => {
    const element = node instanceof Element ? node : node?.parentElement;
    return element?.closest<HTMLElement>('[data-reading-ayah]')?.dataset
      .readingAyah;
  };
  const anchorAyah = getAyahId(selection.anchorNode);
  const focusAyah = getAyahId(selection.focusNode);
  if (!anchorAyah || anchorAyah !== focusAyah) return false;
  const parts = flow.querySelectorAll<HTMLElement>(
    `[data-reading-ayah="${CSS.escape(anchorAyah)}"] > [data-reading-text]`
  );
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first || !last) return false;
  return (
    (selection.anchorNode === first &&
      selection.anchorOffset === 0 &&
      selection.focusNode === last &&
      selection.focusOffset === last.childNodes.length) ||
    (selection.focusNode === first &&
      selection.focusOffset === 0 &&
      selection.anchorNode === last &&
      selection.anchorOffset === last.childNodes.length)
  );
}

function findAnchorLine(
  { itemIndexes, lines }: Layout,
  anchor: ReadingScrollPosition,
  index: number
) {
  const item = itemIndexes.get(anchor.id);
  if (item === undefined) return -1;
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
  activeText,
  mode,
  viewport,
  onNearStart,
  onNearEnd,
  initialPosition,
  initialUuid,
  recordInitialPosition,
  onPositionChange,
  onPassageChange,
  onPassageSelect,
  selectedPassageUuid,
  onSelectWholeItem,
  hasMore,
  prefetchDistance = 0,
  selectWholeItems = false,
  lineHeight,
  paragraphGap = 0,
  leadingLabelWidth = 0,
  endPadding = 0,
  blockHeight = lineHeight,
  rowDividerColor,
  fontFamily,
  fontSize,
  ...styles
}: Omit<BoxProps, 'lineHeight'> &
  ReadingFlowViewport & {
    items: ReadingFlowItem[];
    mode: ReadingFlowMode;
    lineHeight: number;
    paragraphGap?: number;
    leadingLabelWidth?: number;
    endPadding?: number;
    blockHeight?: number;
    rowDividerColor?: string;
    onSelectWholeItem?: (itemId: string) => void;
    activeText?: { id: string; word?: number };
  }) {
  const flowRef = useRef<HTMLDivElement>(null);
  const reportSelection = useEffectEvent(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim())
      return;
    if (
      !selection.rangeCount ||
      !flowRef.current?.contains(selection.focusNode)
    )
      return;
    const node = selection.getRangeAt(0).startContainer;
    const element = node instanceof Element ? node : node?.parentElement;
    if (!element || !flowRef.current?.contains(element)) return;
    const id = element.closest<HTMLElement>('[data-reading-ayah]')?.dataset
      .readingAyah;
    const passage = items.find((item) => item.id === id)?.passage;
    if (passage) onPassageSelect?.(passage);
  });
  const canSelectPassage = Boolean(onPassageSelect);
  useEffect(() => {
    const flow = flowRef.current;
    if (!canSelectPassage || !flow) return;
    let selecting = false;
    let changed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      clearTimeout(timer);
      if (selecting) return;
      timer = setTimeout(() => {
        changed = false;
        reportSelection();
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
    flow.addEventListener('pointerdown', start);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
    document.addEventListener('selectionchange', selected);
    return () => {
      clearTimeout(timer);
      flow.removeEventListener('pointerdown', start);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      document.removeEventListener('selectionchange', selected);
    };
  }, [canSelectPassage]);
  const tailRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({
    width: 0,
    height: 0,
    font: '',
    fontSizePx: 0,
    wordSpacing: 0,
  });
  const [windowLine, setWindowLine] = useState(0);
  const hoveredAyah = useRef<string>(undefined);
  const lastScrollTop = useRef(0);
  const scrollVelocity = useRef(0);
  const lastScrollTime = useRef(0);
  const [initialAnchor] = useState(() => {
    if (initialPosition) return initialPosition;
    if (initialUuid === undefined) return;
    const item = items.find((item) => item.passage?.uuid === initialUuid);
    if (item)
      return {
        id: item.id,
        uuid: initialUuid,
        offset: 0,
        ...(item.kind === 'text' && { word: 0 }),
      };
  });
  const pendingRestore = useRef(initialAnchor);
  const scrollAnchor = useRef<ReadingScrollPosition>(undefined);
  const lastLayout = useRef<Layout>(undefined);
  const measuredRuns = useRef(
    new WeakMap<HTMLSpanElement, { line: ReadingLine; available: number }>()
  );
  const laidOutViewport = useRef({ width: 0, height: 0 });
  const reportPosition = useRef(onPositionChange);
  const reportPassage = useRef(onPassageChange);
  const lastReportedPassage = useRef<number>(undefined);
  const loadBefore = useRef(onNearStart);
  const loadAfter = useRef(onNearEnd);
  const waitingForEarlierPage = useRef(false);
  useLayoutEffect(() => {
    reportPosition.current = onPositionChange;
    reportPassage.current = onPassageChange;
    loadBefore.current = onNearStart;
    loadAfter.current = onNearEnd;
  }, [onPositionChange, onPassageChange, onNearStart, onNearEnd]);

  function publishPassage(layout: Layout, anchor?: ReadingScrollPosition) {
    if (
      !anchor ||
      anchor.uuid === undefined ||
      anchor.uuid === lastReportedPassage.current
    )
      return;
    const index = layout.itemIndexes.get(anchor.id);
    const passage =
      index === undefined ? undefined : layout.items[index].passage;
    if (passage) {
      lastReportedPassage.current = passage.uuid;
      reportPassage.current?.(passage);
    }
  }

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
            : {
                width,
                height,
                font,
                fontSizePx: Number.parseFloat(fontSize),
                wordSpacing: spacing,
              }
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
      const { height } = laidOutViewport.current;
      const layout = lastLayout.current;
      if (
        !layout ||
        pendingRestore.current ||
        flow.clientWidth !== laidOutViewport.current.width ||
        viewport.clientHeight !== height
      )
        return;
      const top = viewport.scrollTop;
      if (lastScrollTop.current !== top) {
        const previousTop = lastScrollTop.current;
        const now = performance.now();
        const elapsed = now - lastScrollTime.current;
        if (elapsed > 0) {
          const instantaneous = Math.abs(top - previousTop) / elapsed;
          scrollVelocity.current =
            scrollVelocity.current * 0.7 + instantaneous * 0.3;
        }
        lastScrollTime.current = now;
        const contentHeight = layout.offsets[layout.lines.length];
        if (tailRef.current?.style.height && top + height <= contentHeight) {
          tailRef.current.style.height = '';
        }
        scrollAnchor.current = getScrollAnchor(layout, top);
        if (scrollAnchor.current) {
          reportPosition.current?.(scrollAnchor.current);
          publishPassage(layout, scrollAnchor.current);
        }
        lastScrollTop.current = top;
        const nextWindowLine = renderWindowLine(top, height, layout.offsets);
        if (
          nextWindowLine !==
          renderWindowLine(previousTop, height, layout.offsets)
        )
          setWindowLine(nextWindowLine);

        const minimumLead = Math.max(prefetchDistance, height * 2);
        const distance = Math.min(
          Math.max(minimumLead, scrollVelocity.current * 900),
          Math.max(minimumLead, height * 4)
        );
        if (top <= distance && top < previousTop) {
          waitingForEarlierPage.current = loadBefore.current?.() === false;
        } else {
          waitingForEarlierPage.current = false;
        }
        // A fast scroll can move the prefetch threshold past the previous position.
        if (top > previousTop && contentHeight - top - height <= distance)
          loadAfter.current?.();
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
  }, [viewport, prefetchDistance, fontFamily, fontSize]);

  useEffect(() => {
    if (waitingForEarlierPage.current)
      waitingForEarlierPage.current = onNearStart?.() === false;
  }, [onNearStart]);

  const { width, height, font, fontSizePx, wordSpacing } = size;
  const isMeasured = width > 0 || !viewport;
  const labelWidth = width
    ? Math.min(leadingLabelWidth, Math.floor(width / 3))
    : leadingLabelWidth;
  const fontMetrics = useMemo(
    () => getFontMetrics(font, wordSpacing),
    [font, wordSpacing]
  );
  const metrics = useMemo(
    () => ({
      ...fontMetrics,
      fontSize: fontSizePx,
      width: width
        ? Math.max(1, width - readingInlineInset * 2 - labelWidth - 1)
        : Infinity,
    }),
    [fontMetrics, fontSizePx, width, labelWidth]
  );
  const itemIndexes = useMemo(
    () => new Map(items.map(({ id }, index) => [id, index])),
    [items]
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
    // The cumulative heights keep headers and text in the same scrollable flow.
    const offsets = [0];
    for (const line of lines)
      offsets.push(
        offsets[offsets.length - 1] +
          (line.kind === 'block'
            ? blockHeight
            : lineHeight + (line.fragments.at(-1)?.endsItem ? paragraphGap : 0))
      );
    return { items, itemIndexes, lines, metrics, mode, offsets };
  }, [
    isMeasured,
    items,
    itemIndexes,
    metrics,
    mode,
    lineHeight,
    blockHeight,
    paragraphGap,
  ]);

  useLayoutEffect(() => {
    const previous = lastLayout.current;
    lastLayout.current = layout;
    if (!viewport || !width || !height || !layout.lines.length) return;
    const previousSize = laidOutViewport.current;
    laidOutViewport.current = { width, height };
    // A resize can change the width and font in separate renders. Keep the
    // original word until the user scrolls again.
    const restoring = pendingRestore.current;
    const currentLine = lineAt(layout.offsets, viewport.scrollTop);
    if (
      !restoring &&
      previous &&
      previousSize.width === width &&
      previousSize.height === height &&
      (previous === layout ||
        (previous.lines[currentLine] === layout.lines[currentLine] &&
          previous.offsets[currentLine] === layout.offsets[currentLine] &&
          previous.offsets[currentLine + 1] ===
            layout.offsets[currentLine + 1]))
    ) {
      // Fetch status changes and appended pages leave the visible line in place.
      // Writing scrollTop here can interrupt the browser's in-progress scroll.
      return;
    }
    const top = lastScrollTop.current;
    const anchor =
      restoring ??
      (scrollAnchor.current ??= previous && getScrollAnchor(previous, top));
    if (!anchor) {
      publishPassage(layout, getScrollAnchor(layout, viewport.scrollTop));
      return;
    }
    const legacy = anchor.id === 'legacy-offset';
    const matchingAnchor =
      restoring &&
      anchor.uuid !== undefined &&
      !layout.itemIndexes.has(anchor.id)
        ? layout.items.find(
            (item) =>
              item.passage?.uuid === anchor.uuid &&
              (anchor.word === undefined || item.kind === 'text')
          )
        : undefined;
    const resolvedAnchor = matchingAnchor
      ? {
          ...anchor,
          id: matchingAnchor.id,
          word: matchingAnchor.kind === 'text' ? 0 : undefined,
        }
      : anchor;
    const index = legacy
      ? -1
      : findAnchorLine(layout, resolvedAnchor, lineAt(layout.offsets, top));
    const start = layout.offsets[index] ?? 0;
    const rowHeight = (layout.offsets[index + 1] ?? start) - start;
    const nextTop = legacy
      ? anchor.offset
      : start + Math.min(anchor.offset, Math.max(0, rowHeight - 1));
    const maxTop =
      layout.offsets[layout.lines.length] + (hasMore ? 0 : endPadding) - height;
    if ((index < 0 && !legacy) || (restoring && nextTop > maxTop)) {
      if (restoring && index < 0 && hasMore) {
        onNearEnd?.();
        return;
      }
      if (!legacy && index < 0) {
        pendingRestore.current = undefined;
        publishPassage(layout, getScrollAnchor(layout, viewport.scrollTop));
        return;
      }
    }
    pendingRestore.current = undefined;
    scrollAnchor.current = legacy
      ? getScrollAnchor(layout, nextTop)
      : resolvedAnchor;
    // When a taller pane reaches the end of the text, leave room below the
    // final line so increasing the viewport cannot push the passage upward.
    if (tailRef.current && !legacy && nextTop > 0) {
      tailRef.current.style.height = `${Math.max(0, Math.ceil(nextTop - maxTop))}px`;
    }
    if (nextTop !== viewport.scrollTop) viewport.scrollTop = nextTop;
    lastScrollTop.current = viewport.scrollTop;
    publishPassage(layout, scrollAnchor.current);
    if (restoring && recordInitialPosition && scrollAnchor.current)
      reportPosition.current?.(scrollAnchor.current);
    setWindowLine(renderWindowLine(viewport.scrollTop, height, layout.offsets));
  }, [
    layout,
    viewport,
    width,
    height,
    hasMore,
    endPadding,
    onNearEnd,
    recordInitialPosition,
  ]);

  useEffect(() => {
    if (
      isMeasured &&
      height > 0 &&
      layout.offsets[layout.lines.length] - lastScrollTop.current - height <=
        Math.max(prefetchDistance, height * 2)
    ) {
      onNearEnd?.();
    }
  }, [isMeasured, height, layout, prefetchDistance, onNearEnd]);

  const { lines, offsets } = layout;
  const overscan = Math.max(height, 4 * Math.max(lineHeight, blockHeight));
  const windowTop = offsets[Math.min(windowLine, lines.length)];
  let start = lineAt(offsets, windowTop - overscan);
  let end = Math.min(
    lines.length,
    lineAt(offsets, windowTop + height + overscan) + 1
  );
  const rowShadow = rowDividerColor && `inset 0 -1px 0 ${rowDividerColor}`;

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
    const available = Math.max(
      1,
      flow.clientWidth - readingInlineInset * 2 - labelWidth
    );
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
    if (hoveredAyah.current) markHoveredAyah(flow, hoveredAyah.current);
  }, [layout, width, start, end, labelWidth]);

  function highlightAyah(flow: HTMLElement, ayah?: string) {
    if (hoveredAyah.current === ayah) return;
    hoveredAyah.current = ayah;
    markHoveredAyah(flow, ayah);
  }

  function ayahFromTarget(target: EventTarget | null) {
    if (
      !(target instanceof Element) ||
      target.closest('[data-reading-ayah-marker]')
    )
      return;
    return target.closest<HTMLElement>('[data-reading-ayah]')?.dataset
      .readingAyah;
  }

  return (
    <Box
      {...styles}
      data-reading-flow=""
      fontFamily={fontFamily}
      fontSize={fontSize}
      lineHeight={`${lineHeight}px`}
      px={`${readingInlineInset}px`}
      overflowX="clip"
      ref={flowRef}
      flexShrink={0}
      onPointerOver={
        selectWholeItems
          ? (event) => {
              if (event.pointerType === 'mouse')
                highlightAyah(
                  event.currentTarget,
                  ayahFromTarget(event.target)
                );
            }
          : undefined
      }
      onPointerLeave={
        selectWholeItems
          ? (event) => highlightAyah(event.currentTarget)
          : undefined
      }
      onClick={
        selectWholeItems
          ? (event) => {
              const ayah = ayahFromTarget(event.target);
              const selection = window.getSelection();
              if (
                !ayah ||
                !selection ||
                (!selection.isCollapsed &&
                  !isWholeAyahSelection(event.currentTarget, selection))
              )
                return;
              const parts = event.currentTarget.querySelectorAll(
                `[data-reading-ayah="${CSS.escape(ayah)}"] > [data-reading-text]`
              );
              const first = parts[0];
              const last = parts[parts.length - 1];
              if (first && last) {
                onSelectWholeItem?.(ayah);
                selection.setBaseAndExtent(
                  first,
                  0,
                  last,
                  last.childNodes.length
                );
              }
            }
          : undefined
      }
    >
      <div aria-hidden="true" style={{ height: offsets[start] }} />
      {lines.slice(start, end).map((line) => {
        const key =
          line.kind === 'block'
            ? items[line.item].id
            : `${items[line.fragments[0].item].id}:${line.fragments[0].firstWord}`;
        const active =
          line.kind === 'text' &&
          activeText &&
          line.fragments.some(
            ({ item, firstWord, lastWord }) =>
              items[item].id === activeText.id &&
              (activeText.word === undefined ||
                (activeText.word >= firstWord && activeText.word <= lastWord))
          )
            ? activeText
            : undefined;
        return (
          <ReadingRow
            key={key}
            line={line}
            items={items}
            activeId={active?.id}
            activeWord={active?.word}
            selectedPassageUuid={selectedPassageUuid}
            direction={styles.dir}
            lineHeight={lineHeight}
            leadingLabelWidth={labelWidth}
            paragraphGap={
              line.kind === 'text' && line.fragments.at(-1)?.endsItem
                ? paragraphGap
                : 0
            }
            blockHeight={blockHeight}
            rowShadow={rowShadow || undefined}
          />
        );
      })}
      <div
        aria-hidden="true"
        style={{ height: offsets[lines.length] - offsets[end] }}
      />
      <div aria-hidden="true" ref={tailRef} />
      {!hasMore && endPadding > 0 && (
        <div
          aria-hidden="true"
          data-reading-end-padding=""
          style={{ height: endPadding }}
        />
      )}
    </Box>
  );
}

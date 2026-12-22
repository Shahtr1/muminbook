import { useInfiniteQuery } from '@tanstack/react-query';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useEffect, useId, useState, type RefObject } from 'react';
import { annotationQueryKey, getBookAnnotations } from '../../../suhuf.service';
import {
  suhufReadingRailControlGap,
  suhufReadingRailControlSize,
} from '../../../suhufIdentity';

interface AnnotationMarkerPosition {
  id: string;
  comment: string;
  label: string;
  x: number;
  y: number;
}

export interface BookAnnotationMarker extends AnnotationMarkerPosition {
  container: HTMLElement;
}

export function positionAnnotationMarkers<
  Marker extends AnnotationMarkerPosition,
>(
  markers: Marker[],
  size: number,
  gap: number,
  bounds: { left: number; top: number; right: number; bottom: number }
) {
  const placed: (Marker & { width: number })[] = [];
  for (const marker of markers) {
    const width = marker.comment ? size * 2 + gap : size;
    if (bounds.right - bounds.left < width || bounds.bottom - bounds.top < size)
      continue;
    const clampX = (x: number) =>
      Math.max(bounds.left, Math.min(x, bounds.right - width));
    const clampY = (y: number) =>
      Math.max(bounds.top, Math.min(y, bounds.bottom - size));
    const xPositions = [
      marker.x,
      ...placed.flatMap((other) => [
        other.x + other.width + gap,
        other.x - width - gap,
      ]),
    ]
      .map(clampX)
      .sort((a, b) => Math.abs(a - marker.x) - Math.abs(b - marker.x));
    const yPositions = [
      marker.y,
      ...placed.flatMap((other) => [
        other.y - size - gap,
        other.y + size + gap,
      ]),
    ]
      .map(clampY)
      .sort((a, b) => Math.abs(a - marker.y) - Math.abs(b - marker.y));
    let position: { x: number; y: number } | undefined;
    for (const y of yPositions) {
      const x = xPositions.find((candidate) =>
        placed.every(
          (other) =>
            candidate + width + gap <= other.x ||
            candidate >= other.x + other.width + gap ||
            y + size + gap <= other.y ||
            y >= other.y + size + gap
        )
      );
      if (x !== undefined) {
        position = { x, y };
        break;
      }
    }
    if (position) placed.push({ ...marker, ...position, width });
  }
  return placed;
}

export function highlightRange(
  parts: Element[],
  text: string,
  expectedOffset?: number
) {
  const nodes: Text[] = [];
  for (const part of parts) {
    const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  }
  const joined = nodes.map((node) => node.data).join('');
  const offset = joined.indexOf(text);
  if (offset < 0 || joined.indexOf(text, offset + 1) >= 0) return;
  if (expectedOffset !== undefined && offset !== expectedOffset) return;
  let position = 0;
  let start: { node: Text; offset: number } | undefined;
  let end: { node: Text; offset: number } | undefined;
  for (const node of nodes) {
    const next = position + node.length;
    if (!start && offset < next) start = { node, offset: offset - position };
    if (!end && offset + text.length <= next)
      end = { node, offset: offset + text.length - position };
    position = next;
  }
  if (!start || !end) return;
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  return range;
}

export function useBookHighlights(
  source: string | undefined,
  root: RefObject<HTMLElement | null>
) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [markers, setMarkers] = useState<BookAnnotationMarker[]>([]);
  const controlSize =
    useSafeBreakpointValue(suhufReadingRailControlSize) ??
    suhufReadingRailControlSize.base;
  const controlGap =
    useSafeBreakpointValue(suhufReadingRailControlGap) ??
    suhufReadingRailControlGap.base;
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: [...annotationQueryKey, source],
      queryFn: ({ signal, pageParam }) =>
        getBookAnnotations(source!, pageParam, signal),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
      enabled: Boolean(source),
    });
  useEffect(() => {
    if (source && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, source]);

  useEffect(() => {
    const registry = typeof CSS === 'undefined' ? undefined : CSS.highlights;
    const element = root.current;
    if (!element || !source || !registry || !('Highlight' in window)) return;
    const style = document.createElement('style');
    style.textContent = `
      ::highlight(suhuf-${id}-highlight) { background-color: rgba(241, 201, 90, .42); }
      ::highlight(suhuf-${id}-comment) { background-color: rgba(234, 128, 42, .42); }
    `;
    document.head.append(style);
    let frame = 0;
    const render = () => {
      frame = 0;
      registry.delete(`suhuf-${id}-highlight`);
      registry.delete(`suhuf-${id}-comment`);
      const grouped = new Map<'highlight' | 'comment', Range[]>();
      const visibleMarkers: BookAnnotationMarker[] = [];
      const viewport = element.querySelector<HTMLElement>(
        '[aria-label="Book text"]'
      );
      if (!viewport) return;
      const textRect = viewport.getBoundingClientRect();
      const scrollTop = viewport.scrollTop;
      for (const annotation of data?.pages.flatMap(
        (page) => page.items ?? []
      ) ?? []) {
        if (annotation.source !== source || annotation.status !== 'current')
          continue;
        const parts = [
          ...element.querySelectorAll(
            `[data-reading-passage-uuid="${annotation.uuid}"] [data-reading-text]`
          ),
        ];
        const range = highlightRange(
          parts,
          annotation.selectedText,
          annotation.offset
        );
        if (!range) continue;
        const kind = annotation.comment ? 'comment' : 'highlight';
        grouped.set(kind, [...(grouped.get(kind) ?? []), range]);
        const rects = Array.from(range.getClientRects())
          .filter((part) => part.width > 0 && part.height > 0)
          .sort((a, b) => a.top - b.top || a.left - b.left);
        const rect = rects[0];
        const container =
          range.startContainer.parentElement?.closest<HTMLElement>(
            '[data-reading-line]'
          );
        if (!rect || !container) continue;
        visibleMarkers.push({
          id: annotation._id,
          comment: annotation.comment,
          label: annotation.label,
          container,
          x: rect.left - textRect.left - controlSize / 2,
          y: rect.top - textRect.top + scrollTop - controlSize + 5,
        });
      }
      // Calculate in scroll-content coordinates, then anchor each control to its
      // rendered line. Scrolling moves the line and control together naturally.
      setMarkers(
        positionAnnotationMarkers(visibleMarkers, controlSize, controlGap, {
          left: 0,
          top: 0,
          right: viewport.clientWidth,
          bottom: viewport.scrollHeight,
        }).map((marker) => {
          const row = marker.container.getBoundingClientRect();
          return {
            ...marker,
            x: marker.x - (row.left - textRect.left),
            y: marker.y - (row.top - textRect.top + scrollTop),
          };
        })
      );
      for (const [color, ranges] of grouped)
        registry.set(`suhuf-${id}-${color}`, new Highlight(...ranges));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const isControlNode = (node: Node) => {
      const target = node instanceof Element ? node : node.parentElement;
      return Boolean(target?.closest('[data-annotation-controls]'));
    };
    const observer = new MutationObserver((records) => {
      if (
        records.some((record) => {
          if (isControlNode(record.target)) return false;
          if (record.type !== 'childList') return true;
          return [...record.addedNodes, ...record.removedNodes].some(
            (node) => !isControlNode(node)
          );
        })
      )
        schedule();
    });
    observer.observe(element, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(element);
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      style.remove();
      registry.delete(`suhuf-${id}-highlight`);
      registry.delete(`suhuf-${id}-comment`);
      setMarkers([]);
    };
  }, [controlGap, controlSize, data, id, root, source]);
  return { markers, controlSize, controlGap };
}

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
    const annotations = (
      data?.pages.flatMap((page) => page.items ?? []) ?? []
    ).filter(
      (annotation) =>
        annotation.source === source && annotation.status === 'current'
    );
    if (!annotations.length) return;
    const style = document.createElement('style');
    style.textContent = `
      ::highlight(suhuf-${id}-highlight) { background-color: rgba(241, 201, 90, .42); }
      ::highlight(suhuf-${id}-comment) { background-color: rgba(234, 128, 42, .42); }
    `;
    document.head.append(style);
    let frame = 0;
    let viewport: HTMLElement | null = null;
    const render = () => {
      frame = 0;
      registry.delete(`suhuf-${id}-highlight`);
      registry.delete(`suhuf-${id}-comment`);
      const grouped = new Map<'highlight' | 'comment', Range[]>();
      const visibleMarkers: BookAnnotationMarker[] = [];
      if (!viewport) return;
      const textRect = viewport.getBoundingClientRect();
      const scrollTop = viewport.scrollTop;
      const partsByPassage = new Map<number, Element[]>();
      for (const part of viewport.querySelectorAll(
        '[data-reading-passage-uuid] [data-reading-text]'
      )) {
        const passage = part.closest<HTMLElement>(
          '[data-reading-passage-uuid]'
        );
        const uuid = Number(passage?.dataset.readingPassageUuid);
        const parts = partsByPassage.get(uuid);
        if (parts) parts.push(part);
        else partsByPassage.set(uuid, [part]);
      }
      for (const annotation of annotations) {
        const parts = partsByPassage.get(annotation.uuid);
        if (!parts) continue;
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
      const nextMarkers = positionAnnotationMarkers(
        visibleMarkers,
        controlSize,
        controlGap,
        {
          left: 0,
          top: 0,
          right: viewport.clientWidth,
          bottom: viewport.scrollHeight,
        }
      ).map((marker) => {
        const row = marker.container.getBoundingClientRect();
        return {
          ...marker,
          x: marker.x - (row.left - textRect.left),
          y: marker.y - (row.top - textRect.top + scrollTop),
        };
      });
      setMarkers((previous) =>
        previous.length === nextMarkers.length &&
        previous.every((marker, index) => {
          const next = nextMarkers[index];
          return (
            marker.id === next.id &&
            marker.comment === next.comment &&
            marker.label === next.label &&
            marker.container === next.container &&
            Math.abs(marker.x - next.x) < 0.1 &&
            Math.abs(marker.y - next.y) < 0.1
          );
        })
          ? previous
          : nextMarkers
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
    const resizeObserver = new ResizeObserver(schedule);
    const bindViewport = () => {
      // Navigation replaces the keyed reader. Sidebar virtualization must not
      // invalidate ranges while the existing book text is still mounted.
      if (viewport && element.contains(viewport)) return;
      const next = element.querySelector<HTMLElement>(
        '[aria-label="Book text"]'
      );
      if (next === viewport) return;
      observer.disconnect();
      resizeObserver.disconnect();
      viewport = next;
      if (viewport) {
        observer.observe(viewport, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['style', 'class'],
        });
        resizeObserver.observe(viewport);
      } else {
        setMarkers((previous) => (previous.length ? [] : previous));
      }
      schedule();
    };
    const viewportObserver = new MutationObserver(bindViewport);
    viewportObserver.observe(element, { childList: true, subtree: true });
    bindViewport();
    window.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      viewportObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      style.remove();
      registry.delete(`suhuf-${id}-highlight`);
      registry.delete(`suhuf-${id}-comment`);
      setMarkers((previous) => (previous.length ? [] : previous));
    };
  }, [controlGap, controlSize, data, id, root, source]);
  return { markers, controlSize, controlGap };
}

import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useId, useState, type RefObject } from 'react';
import {
  annotationQueryKey,
  getBookAnnotations,
  type BookAnnotation,
} from '../../../suhuf.service';

export interface BookCommentMarker {
  id: string;
  comment: string;
  label: string;
  x: number;
  y: number;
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
  const [markers, setMarkers] = useState<BookCommentMarker[]>([]);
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
      ::highlight(suhuf-${id}-comment) { background-color: color-mix(in srgb, var(--chakra-colors-brand-500) 38%, transparent); }
    `;
    document.head.append(style);
    let frame = 0;
    const render = () => {
      frame = 0;
      registry.delete(`suhuf-${id}-highlight`);
      registry.delete(`suhuf-${id}-comment`);
      const grouped = new Map<'highlight' | 'comment', Range[]>();
      const visibleMarkers: BookCommentMarker[] = [];
      const rootRect = element.getBoundingClientRect();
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
        if (annotation.comment) {
          const rect = range.getBoundingClientRect();
          const sidebar = element
            .querySelector('[aria-label="Book sidebar"]')
            ?.getBoundingClientRect();
          const coveredBySidebar =
            sidebar && rect.left < sidebar.right && rect.right > sidebar.left;
          if (
            !coveredBySidebar &&
            rect.bottom >= rootRect.top &&
            rect.top <= rootRect.bottom
          )
            visibleMarkers.push({
              id: annotation._id,
              comment: annotation.comment,
              label: annotation.label,
              x: Math.max(0, rect.left - rootRect.left - 20),
              y: Math.max(0, rect.top - rootRect.top),
            });
        }
      }
      setMarkers(visibleMarkers);
      for (const [color, ranges] of grouped)
        registry.set(`suhuf-${id}-${color}`, new Highlight(...ranges));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(element, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    element.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      style.remove();
      registry.delete(`suhuf-${id}-highlight`);
      registry.delete(`suhuf-${id}-comment`);
      setMarkers([]);
    };
  }, [data, id, root, source]);
  return markers;
}

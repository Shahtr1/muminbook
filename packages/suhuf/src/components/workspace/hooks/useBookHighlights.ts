import { useInfiniteQuery } from '@tanstack/react-query';
import { matchBookAnnotationText } from '@muminbook/core';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useEffect, useLayoutEffect, useId, useState } from 'react';
import {
  annotationQueryKey,
  getBookAnnotations,
} from '../../../services/suhuf.service';
import {
  annotationHadithSection,
  annotationTextNodes,
} from '../../../bookAnnotationSelection';
import { useVisibleBookAnnotations } from '../../../hooks/useBookAnnotationChanges';
import { suhufAnnotationBackgrounds } from '../../../suhufColors';
import type { ConnectionSelection } from '../../../workspace/workspaceTypes';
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
  pending?: boolean;
}

export function positionAnnotationMarkers<
  Marker extends AnnotationMarkerPosition,
>(
  markers: Marker[],
  size: number,
  gap: number,
  bounds: { left: number; right: number },
  canDelete = true
) {
  const placed: (Marker & { width: number })[] = [];
  for (const marker of markers) {
    if (!marker.comment && !canDelete) continue;
    const width = marker.comment && canDelete ? size * 2 + gap : size;
    if (bounds.right - bounds.left < width) continue;
    const clampX = (x: number) =>
      Math.max(bounds.left, Math.min(x, bounds.right - width));
    const adjacent = placed.filter(
      (other) => Math.abs(other.y - marker.y) < size
    );
    const xPositions = [
      marker.x,
      ...adjacent.flatMap((other) => [
        other.x + other.width + gap,
        other.x - width - gap,
      ]),
    ]
      .map(clampX)
      .sort((a, b) => Math.abs(a - marker.x) - Math.abs(b - marker.x));
    const x = xPositions.find((candidate) =>
      adjacent.every(
        (other) =>
          candidate + width + gap <= other.x ||
          candidate >= other.x + other.width + gap
      )
    );
    if (x !== undefined) placed.push({ ...marker, x, width });
  }
  return placed;
}

export function highlightRange(
  parts: Element[],
  text: string,
  textOffset?: number
) {
  const fragments = parts.map(annotationTextNodes);
  const joined = fragments
    .map((nodes) => nodes.map((node) => node.data).join(''))
    .join(' ');
  const firstOffset = parts[0]?.closest<HTMLElement>(
    '[data-reading-text-offset]'
  )?.dataset.readingTextOffset;
  if (textOffset !== undefined && firstOffset === undefined) return;
  const match = matchBookAnnotationText(
    joined,
    text,
    textOffset === undefined ? undefined : textOffset - Number(firstOffset)
  );
  if (match.status !== 'matched') return;
  let position = 0;
  let start: { node: Text; offset: number } | undefined;
  let end: { node: Text; offset: number } | undefined;
  for (const nodes of fragments) {
    for (const node of nodes) {
      const next = position + node.length;
      if (!start && match.offset < next)
        start = { node, offset: match.offset - position };
      if (!end && match.end <= next)
        end = { node, offset: match.end - position };
      position = next;
    }
    position++;
  }
  if (!start || !end) return;
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  return range;
}

export function visibleHighlight(
  parts: Element[],
  text: string,
  textOffset?: number
) {
  const range = highlightRange(parts, text, textOffset);
  if (range || textOffset === undefined)
    return { ranges: range ? [range] : [], start: range };

  // A long ayah or tafsir passage can span more rows than the viewport mounts.
  const normalize = (value: string) =>
    value.replace(/[ \t\r\n\f]+/gu, ' ').trim();
  const selected = normalize(text);
  const selectionEnd = textOffset + selected.length;
  const ranges: Range[] = [];
  let start: Range | undefined;
  for (const part of parts) {
    const rawOffset = part.closest<HTMLElement>('[data-reading-text-offset]')
      ?.dataset.readingTextOffset;
    if (rawOffset === undefined) continue;
    const offset = Number(rawOffset);
    const fragment = normalize(
      annotationTextNodes(part)
        .map((node) => node.data)
        .join('')
    );
    const from = Math.max(offset, textOffset);
    const to = Math.min(offset + fragment.length, selectionEnd);
    if (to <= from) continue;
    const visibleText = selected.slice(from - textOffset, to - textOffset);
    if (fragment.slice(from - offset, to - offset) !== visibleText) continue;
    const visible = highlightRange([part], visibleText, from);
    if (!visible) continue;
    ranges.push(visible);
    if (from === textOffset) start = visible;
  }
  return { ranges, start };
}

export function useBookHighlights(
  workspaceId: string,
  source: string | undefined,
  root: HTMLElement | null,
  {
    draft,
    canDelete = true,
  }: {
    draft?: Pick<
      ConnectionSelection,
      'passage' | 'selectedText' | 'textOffset' | 'section'
    >;
    canDelete?: boolean;
  } = {}
) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [markers, setMarkers] = useState<BookAnnotationMarker[]>([]);
  const controlSize =
    useSafeBreakpointValue(suhufReadingRailControlSize) ??
    suhufReadingRailControlSize.base;
  const controlGap =
    useSafeBreakpointValue(suhufReadingRailControlGap) ??
    suhufReadingRailControlGap.base;
  const query = useInfiniteQuery({
    queryKey: [...annotationQueryKey(workspaceId), source],
    queryFn: ({ signal, pageParam }) =>
      getBookAnnotations(workspaceId, source!, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: Boolean(source),
  });
  const {
    data,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = query;
  const annotations = useVisibleBookAnnotations(data, source);
  useEffect(() => {
    if (source && hasNextPage && !isFetchingNextPage && !isFetchNextPageError)
      void fetchNextPage();
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    source,
  ]);

  useLayoutEffect(() => {
    const registry = typeof CSS === 'undefined' ? undefined : CSS.highlights;
    const element = root;
    if (!element || !source || !registry || !('Highlight' in window)) return;
    const current = annotations.filter(
      (annotation) =>
        annotation.source === source &&
        annotation.status === 'current' &&
        annotation.type !== 'bookmark'
    );
    if (!current.length && !draft) return;
    const annotationIndexes = new Map<number, number[]>();
    for (const [index, annotation] of current.entries()) {
      const indexes = annotationIndexes.get(annotation.uuid);
      if (indexes) indexes.push(index);
      else annotationIndexes.set(annotation.uuid, [index]);
    }
    const style = document.createElement('style');
    style.textContent = `
      ::highlight(suhuf-${id}-highlight) { background-color: ${suhufAnnotationBackgrounds.highlight}; }
      ::highlight(suhuf-${id}-comment) { background-color: ${suhufAnnotationBackgrounds.comment}; }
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
      let viewportPosition:
        { textRect: DOMRect; scrollTop: number } | undefined;
      const partsByPassage = new Map<number, Element[]>();
      for (const part of viewport.querySelectorAll(
        '[data-reading-passage-uuid][data-reading-text-offset] [data-reading-text]'
      )) {
        const passage = part.closest<HTMLElement>(
          '[data-reading-passage-uuid]'
        );
        const uuid = Number(passage?.dataset.readingPassageUuid);
        if (!annotationIndexes.has(uuid) && uuid !== draft?.passage?.uuid)
          continue;
        if (part.closest('details:not([open])')) continue;
        const parts = partsByPassage.get(uuid);
        if (parts) parts.push(part);
        else partsByPassage.set(uuid, [part]);
      }
      // Virtualized readers replace their visible lines during scrolling.
      // Visit only annotations whose passages are mounted, in their saved order.
      const mountedIndexes = [...partsByPassage.keys()]
        .flatMap((uuid) => annotationIndexes.get(uuid) ?? [])
        .sort((first, second) => first - second);
      for (const index of mountedIndexes) {
        const annotation = current[index];
        const parts = partsByPassage
          .get(annotation.uuid)
          ?.filter(
            (part) => annotationHadithSection(part) === annotation.section
          );
        if (!parts?.length) continue;
        const edition = parts[0]?.closest<HTMLElement>('[data-reading-edition]')
          ?.dataset.readingEdition;
        if (edition && !annotation.pending && edition !== annotation.edition)
          continue;
        // Mounted lines may start partway through the source passage.
        const { ranges, start: range } = visibleHighlight(
          parts,
          annotation.selectedText,
          annotation.textOffset
        );
        if (!ranges.length) continue;
        const kind = annotation.comment ? 'comment' : 'highlight';
        const existing = grouped.get(kind);
        if (existing) existing.push(...ranges);
        else grouped.set(kind, ranges);
        if (!range || (!canDelete && !annotation.comment)) continue;
        const parent = range.startContainer.parentElement;
        const container = parent?.closest<HTMLElement>('[data-reading-line]');
        if (!parent || !container || !(range.startContainer instanceof Text))
          continue;
        const start = range.cloneRange();
        const codePoint = range.startContainer.data.codePointAt(
          range.startOffset
        );
        start.setEnd(
          range.startContainer,
          range.startOffset +
            (codePoint !== undefined && codePoint > 0xffff ? 2 : 1)
        );
        const rect = start.getBoundingClientRect();
        const edge =
          window.getComputedStyle(parent).direction === 'rtl'
            ? rect.right
            : rect.left;
        const { textRect, scrollTop } = (viewportPosition ??= {
          textRect: viewport.getBoundingClientRect(),
          scrollTop: viewport.scrollTop,
        });
        visibleMarkers.push({
          id: annotation._id,
          comment: annotation.comment,
          label: annotation.label,
          pending: annotation.pending,
          container,
          x: edge - textRect.left - controlSize / 2,
          y: rect.top - textRect.top + scrollTop - controlSize + 5,
        });
      }
      const draftText = draft?.selectedText?.trim();
      if (draft?.passage && draftText) {
        const parts = partsByPassage
          .get(draft.passage.uuid)
          ?.filter((part) => annotationHadithSection(part) === draft.section);
        const alreadyMarked = current.some(
          (annotation) =>
            annotation.comment &&
            annotation.uuid === draft.passage?.uuid &&
            annotation.section === draft.section &&
            annotation.selectedText === draftText &&
            annotation.textOffset === draft.textOffset
        );
        if (parts?.length && !alreadyMarked) {
          const range = highlightRange(parts, draftText, draft.textOffset);
          if (range) {
            const ranges = grouped.get('comment');
            if (ranges) ranges.push(range);
            else grouped.set('comment', [range]);
          }
        }
      }
      // Calculate in scroll-content coordinates, then anchor each control to its
      // rendered line. Scrolling moves the line and control together naturally.
      const measuredViewport = viewportPosition;
      const nextMarkers = measuredViewport
        ? positionAnnotationMarkers(
            visibleMarkers,
            controlSize,
            controlGap,
            {
              left: 0,
              right: viewport.clientWidth,
            },
            canDelete
          ).map((marker) => {
            const { textRect, scrollTop } = measuredViewport;
            const row = marker.container.getBoundingClientRect();
            return {
              ...marker,
              x: marker.x - (row.left - textRect.left),
              y: marker.y - (row.top - textRect.top + scrollTop),
            };
          })
        : [];
      setMarkers((previous) =>
        previous.length === nextMarkers.length &&
        previous.every((marker, index) => {
          const next = nextMarkers[index];
          return (
            marker.id === next.id &&
            marker.comment === next.comment &&
            marker.label === next.label &&
            marker.pending === next.pending &&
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
          attributeFilter: ['style', 'class', 'open'],
        });
        resizeObserver.observe(viewport);
      } else {
        setMarkers((previous) => (previous.length ? [] : previous));
      }
      render();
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
  }, [
    annotations,
    canDelete,
    controlGap,
    controlSize,
    draft,
    id,
    root,
    source,
  ]);
  return {
    markers,
    controlSize,
    controlGap,
    canModify: canDelete,
    pending: Boolean(source && (query.isPending || hasNextPage)),
    failed: query.isLoadingError || isFetchNextPageError,
    retry: () => {
      if (isFetchNextPageError) void fetchNextPage();
      else void query.refetch();
    },
  };
}

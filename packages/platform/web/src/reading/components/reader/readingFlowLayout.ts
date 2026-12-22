import type { ReactNode } from 'react';
import type { QuranPassage } from '@muminbook/core';
import type { SourceAyahMarker } from '../../types';

export type ReadingFlowMode = 'continuous' | 'paragraphs';

type ReadingMarker = {
  width: number;
  content: ReactNode;
  source?: SourceAyahMarker;
};

type InlineMarker = {
  offset: number;
  label: string;
  content: ReactNode;
  sizing?: { scale: number; padding: number; minWidth: number };
};
type PositionedMarker = { index: number; offset: number };

export type ReadingFlowItem = { passage?: QuranPassage } & (
  | { id: string; kind: 'block'; content: ReactNode }
  | {
      id: string;
      kind: 'text';
      text: string;
      passageTextOffset?: number;
      opening?: { label: string; color: string };
      centered?: boolean;
      presentation?: 'heading' | 'arabic';
      fontScale?: number;
      selectable?: boolean;
      marker?: ReadingMarker;
      leadingLabel?: ReactNode;
      inlineMarkers?: InlineMarker[];
    }
);

type TextFragment = {
  item: number;
  firstWord: number;
  lastWord: number;
  text: string;
  textOffset: number;
  endsItem: boolean;
  inlineMarkers?: PositionedMarker[];
};

export type ReadingLine =
  | { kind: 'block'; item: number }
  | { kind: 'text'; fragments: TextFragment[]; centered: boolean };

export type ReadingLayoutMetrics = {
  width: number;
  measure: (word: string, heading?: boolean, fontScale?: number) => number;
  spaceWidth: number;
  nonBreakingSpaceWidth: number;
  fontSize?: number;
};

const wordsByItem = new WeakMap<
  ReadingFlowItem,
  {
    text: string;
    words: string[];
    offsets: number[];
    inlineMarkers: Map<number, PositionedMarker[]>;
  }
>();

function getWords(item: Extract<ReadingFlowItem, { kind: 'text' }>) {
  const cached = wordsByItem.get(item);
  if (cached?.text === item.text) return cached;
  const markers = item.inlineMarkers ?? [];
  const inlineMarkers = new Map<number, PositionedMarker[]>();
  if (!markers.length) {
    const words = item.text.split(/[ \t\r\n\f]+/u).filter(Boolean);
    const result = {
      text: item.text,
      words,
      offsets: wordOffsets(words),
      inlineMarkers,
    };
    wordsByItem.set(item, result);
    return result;
  }
  const words: string[] = [];
  let markerIndex = 0;
  for (const match of item.text.matchAll(/[^ \t\r\n\f]+/gu)) {
    const word = match[0];
    const wordMarkers: PositionedMarker[] = [];
    while (
      markerIndex < markers.length &&
      markers[markerIndex].offset <= match.index + word.length
    ) {
      wordMarkers.push({
        index: markerIndex,
        offset: Math.max(0, markers[markerIndex].offset - match.index),
      });
      markerIndex++;
    }
    if (wordMarkers.length) inlineMarkers.set(words.length, wordMarkers);
    words.push(word);
  }
  const last = words.length - 1;
  if (last >= 0 && markerIndex < markers.length) {
    const remaining = inlineMarkers.get(last) ?? [];
    while (markerIndex < markers.length) {
      remaining.push({ index: markerIndex++, offset: words[last].length });
    }
    inlineMarkers.set(last, remaining);
  }
  const result = {
    text: item.text,
    words,
    offsets: wordOffsets(words),
    inlineMarkers,
  };
  wordsByItem.set(item, result);
  return result;
}

function wordOffsets(words: string[]) {
  let offset = 0;
  return words.map((word) => {
    const start = offset;
    offset += word.length + 1;
    return start;
  });
}

function sameInlineMarkers(
  first: InlineMarker[] = [],
  second: InlineMarker[] = []
) {
  return (
    first.length === second.length &&
    first.every(({ offset, label, sizing }, index) => {
      const next = second[index];
      return (
        offset === next.offset &&
        label === next.label &&
        sizing?.scale === next.sizing?.scale &&
        sizing?.padding === next.sizing?.padding &&
        sizing?.minWidth === next.sizing?.minWidth
      );
    })
  );
}

function sameMarkerWidth(first?: ReadingMarker, second?: ReadingMarker) {
  if (!first || !second) return first === second;
  return (
    first.width === second.width &&
    first.source?.text === second.source?.text &&
    first.source?.fontSize === second.source?.fontSize &&
    first.source?.inlinePadding === second.source?.inlinePadding
  );
}

function matchesLayoutItems(
  previous: ReadingFlowItem[],
  items: ReadingFlowItem[],
  offset: number
) {
  return previous.every((old, index) => {
    const next = items[offset + index];
    if (old.id !== next.id || old.kind !== next.kind) return false;
    return (
      old.kind === 'block' ||
      (next.kind === 'text' &&
        old.text === next.text &&
        old.passageTextOffset === next.passageTextOffset &&
        old.centered === next.centered &&
        old.presentation === next.presentation &&
        old.fontScale === next.fontScale &&
        sameInlineMarkers(old.inlineMarkers, next.inlineMarkers) &&
        sameMarkerWidth(old.marker, next.marker))
    );
  });
}

export function layoutReadingLines(
  items: ReadingFlowItem[],
  mode: ReadingFlowMode,
  metrics: ReadingLayoutMetrics,
  previous?: { items: ReadingFlowItem[]; lines: ReadingLine[] }
) {
  const { width, measure, spaceWidth, nonBreakingSpaceWidth, fontSize } =
    metrics;
  const addedItems = items.length - (previous?.items.length ?? items.length);
  const canAppend =
    previous && addedItems > 0 && matchesLayoutItems(previous.items, items, 0);

  // Only the last line can change when new pages are appended.
  const previousLines = canAppend ? previous.lines : [];
  const lastLine = previousLines.at(-1);
  const firstFragment =
    lastLine?.kind === 'text' ? lastLine.fragments[0] : undefined;
  const lines = previousLines.slice(0, -1);
  const startItem =
    firstFragment?.item ?? (lastLine?.kind === 'block' ? lastLine.item : 0);

  // A header, centered passage, or paragraph starts a fresh line. An earlier
  // page can only change the wrapping before the first such boundary.
  const canReuseSuffix =
    previous &&
    addedItems > 0 &&
    !canAppend &&
    matchesLayoutItems(previous.items, items, addedItems);
  const suffixStart = canReuseSuffix
    ? previous.lines.findIndex(
        (line) =>
          line.kind === 'block' ||
          ((mode === 'paragraphs' || line.centered) &&
            line.fragments[0].firstWord === 0)
      )
    : -1;
  const boundary = previous?.lines[suffixStart];
  const endItem = boundary
    ? addedItems +
      (boundary.kind === 'block' ? boundary.item : boundary.fragments[0].item)
    : items.length;
  let fragments: TextFragment[] = [];
  let usedWidth = 0;

  function finishLine(centered = false) {
    if (fragments.length) lines.push({ kind: 'text', fragments, centered });
    fragments = [];
    usedWidth = 0;
  }

  for (let itemIndex = startItem; itemIndex < endItem; itemIndex++) {
    const item = items[itemIndex];
    if (item.kind === 'block') {
      finishLine();
      lines.push({ kind: 'block', item: itemIndex });
      continue;
    }

    const separate = mode === 'paragraphs' || !!item.centered;
    if (separate) finishLine();

    const { words, offsets, inlineMarkers } = getWords(item);
    const itemSpaceWidth = spaceWidth * (item.fontScale ?? 1);
    const marker = item.marker;
    const source = marker?.source;
    const sourceWidth = source
      ? (measure(source.text) * source.fontSize) /
          (fontSize || source.fontSize) +
        2 * source.inlinePadding
      : 0;
    const markerWidth = marker
      ? nonBreakingSpaceWidth + Math.max(marker.width, sourceWidth)
      : 0;
    const startWord =
      itemIndex === startItem ? (firstFragment?.firstWord ?? 0) : 0;
    for (let wordIndex = startWord; wordIndex < words.length; wordIndex++) {
      const word = words[wordIndex];
      const endsItem = wordIndex === words.length - 1;
      const wordMarkers = inlineMarkers.get(wordIndex);
      const inlineWidth =
        wordMarkers?.reduce((width, marker) => {
          const inline = item.inlineMarkers![marker.index];
          const { scale, padding, minWidth } = inline.sizing ?? {
            scale: 1,
            padding: 0,
            minWidth: 0,
          };
          return (
            width +
            Math.max(minWidth, measure(inline.label) * scale + 2 * padding)
          );
        }, 0) ?? 0;
      const wordWidth =
        measure(word, item.presentation === 'heading', item.fontScale) +
        inlineWidth +
        (endsItem ? markerWidth : 0);
      // Older reading positions could point to the marker as the last word.
      const lastWord = endsItem && source ? wordIndex + 1 : wordIndex;
      if (fragments.length && usedWidth + itemSpaceWidth + wordWidth > width) {
        finishLine(!!item.centered);
      }

      if (fragments.length) usedWidth += itemSpaceWidth;
      usedWidth += wordWidth;
      const fragment = fragments[fragments.length - 1];
      if (fragment?.item === itemIndex) {
        if (wordMarkers) {
          const offset = fragment.text.length + 1;
          (fragment.inlineMarkers ??= []).push(
            ...wordMarkers.map((marker) => ({
              ...marker,
              offset: marker.offset + offset,
            }))
          );
        }
        fragment.text += ` ${word}`;
        fragment.lastWord = lastWord;
        fragment.endsItem = endsItem;
      } else {
        fragments.push({
          item: itemIndex,
          firstWord: wordIndex,
          lastWord,
          text: word,
          textOffset: (item.passageTextOffset ?? 0) + offsets[wordIndex],
          endsItem,
          ...(wordMarkers && { inlineMarkers: [...wordMarkers] }),
        });
      }
    }
    if (separate) finishLine(!!item.centered);
  }
  finishLine();

  if (previous && suffixStart >= 0) {
    for (let index = suffixStart; index < previous.lines.length; index++) {
      const line = previous.lines[index];
      lines.push(
        line.kind === 'block'
          ? { ...line, item: line.item + addedItems }
          : {
              ...line,
              fragments: line.fragments.map((fragment) => ({
                ...fragment,
                item: fragment.item + addedItems,
              })),
            }
      );
    }
  }
  return lines;
}

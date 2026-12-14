import type { ReactNode } from 'react';
import type { QuranPassage } from '@muminbook/core';
import type { SourceAyahMarker } from '../../types';

export type ReadingFlowMode = 'continuous' | 'paragraphs';

type ReadingMarker = {
  width: number;
  content: ReactNode;
  source?: SourceAyahMarker;
};

export type ReadingFlowItem = { passage?: QuranPassage } & (
  | { id: string; kind: 'block'; content: ReactNode }
  | {
      id: string;
      kind: 'text';
      text: string;
      opening?: { label: string; color: string };
      centered?: boolean;
      selectable?: boolean;
      marker?: ReadingMarker;
    }
);

type TextFragment = {
  item: number;
  firstWord: number;
  lastWord: number;
  text: string;
  endsItem: boolean;
};

export type ReadingLine =
  | { kind: 'block'; item: number }
  | { kind: 'text'; fragments: TextFragment[]; centered: boolean };

export type ReadingLayoutMetrics = {
  width: number;
  measure: (word: string) => number;
  spaceWidth: number;
  nonBreakingSpaceWidth: number;
  fontSize?: number;
};

const wordsByItem = new WeakMap<
  ReadingFlowItem,
  { text: string; words: string[] }
>();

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
        old.centered === next.centered &&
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

    let cached = wordsByItem.get(item);
    if (!cached || cached.text !== item.text) {
      cached = {
        text: item.text,
        words: item.text.split(/[ \t\r\n\f]+/u).filter(Boolean),
      };
      wordsByItem.set(item, cached);
    }
    const { words } = cached;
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
      const wordWidth = measure(word) + (endsItem ? markerWidth : 0);
      // Older reading positions could point to the marker as the last word.
      const lastWord = endsItem && source ? wordIndex + 1 : wordIndex;
      if (fragments.length && usedWidth + spaceWidth + wordWidth > width) {
        finishLine(!!item.centered);
      }

      if (fragments.length) usedWidth += spaceWidth;
      usedWidth += wordWidth;
      const fragment = fragments[fragments.length - 1];
      if (fragment?.item === itemIndex) {
        fragment.text += ` ${word}`;
        fragment.lastWord = lastWord;
        fragment.endsItem = endsItem;
      } else {
        fragments.push({
          item: itemIndex,
          firstWord: wordIndex,
          lastWord,
          text: word,
          endsItem,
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

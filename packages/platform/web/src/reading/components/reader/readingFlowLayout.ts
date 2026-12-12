import type { ReactNode } from 'react';
import type { QuranPassage } from '@muminbook/core';

export type ReadingFlowMode = 'continuous' | 'paragraphs';

export type ReadingFlowItem = { passage?: QuranPassage } & (
  | { id: string; kind: 'block'; content: ReactNode }
  | {
      id: string;
      kind: 'text';
      text: string;
      opening?: { label: string; background: string };
      centered?: boolean;
      marker?: { width: number; content: ReactNode };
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
};

export function layoutReadingLines(
  items: ReadingFlowItem[],
  mode: ReadingFlowMode,
  metrics: ReadingLayoutMetrics,
  previous?: { items: ReadingFlowItem[]; lines: ReadingLine[] }
) {
  const { width, measure, spaceWidth, nonBreakingSpaceWidth } = metrics;
  const canAppend =
    previous &&
    previous.items.length < items.length &&
    previous.items.every((old, i) => {
      const next = items[i];
      if (old.id !== next.id || old.kind !== next.kind) return false;
      return (
        old.kind === 'block' ||
        (next.kind === 'text' &&
          old.text === next.text &&
          old.centered === next.centered &&
          old.marker?.width === next.marker?.width)
      );
    });

  // Only the last line can change when new pages are appended.
  const previousLines = canAppend ? previous.lines : [];
  const lastLine = previousLines.at(-1);
  const firstFragment =
    lastLine?.kind === 'text' ? lastLine.fragments[0] : undefined;
  const lines = previousLines.slice(0, -1);
  const startItem =
    firstFragment?.item ?? (lastLine?.kind === 'block' ? lastLine.item : 0);
  let fragments: TextFragment[] = [];
  let usedWidth = 0;

  function finishLine(centered = false) {
    if (fragments.length) lines.push({ kind: 'text', fragments, centered });
    fragments = [];
    usedWidth = 0;
  }

  for (let itemIndex = startItem; itemIndex < items.length; itemIndex++) {
    const item = items[itemIndex];
    if (item.kind === 'block') {
      finishLine();
      lines.push({ kind: 'block', item: itemIndex });
      continue;
    }

    const separate = mode === 'paragraphs' || !!item.centered;
    if (separate) finishLine();

    const words = item.text.split(/[ \t\r\n\f]+/u).filter(Boolean);
    const startWord =
      itemIndex === startItem ? (firstFragment?.firstWord ?? 0) : 0;
    for (let wordIndex = startWord; wordIndex < words.length; wordIndex++) {
      const word = words[wordIndex];
      const endsItem = wordIndex === words.length - 1;
      const markerWidth =
        endsItem && item.marker ? nonBreakingSpaceWidth + item.marker.width : 0;
      const wordWidth = measure(word) + markerWidth;
      if (fragments.length && usedWidth + spaceWidth + wordWidth > width) {
        finishLine(!!item.centered);
      }

      if (fragments.length) usedWidth += spaceWidth;
      usedWidth += wordWidth;
      const fragment = fragments[fragments.length - 1];
      if (fragment?.item === itemIndex) {
        fragment.text += ` ${word}`;
        fragment.lastWord = wordIndex;
        fragment.endsItem = endsItem;
      } else {
        fragments.push({
          item: itemIndex,
          firstWord: wordIndex,
          lastWord: wordIndex,
          text: word,
          endsItem,
        });
      }
    }
    if (separate) finishLine(!!item.centered);
  }
  finishLine();
  return lines;
}

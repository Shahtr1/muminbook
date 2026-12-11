import { expect, it } from 'vitest';
import {
  layoutReadingLines,
  type ReadingFlowItem,
  type ReadingLine,
} from '../readingFlowLayout';

const items: ReadingFlowItem[] = [
  {
    id: '1',
    kind: 'text',
    text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ',
    marker: { width: 3, content: '1' },
  },
  {
    id: '2',
    kind: 'text',
    text: 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ',
    marker: { width: 3, content: '2' },
  },
  { id: 'header', kind: 'block', content: 'Chapter' },
  { id: '3', kind: 'text', text: 'The All-Merciful, the Especially Merciful.' },
];

function fragments(lines: ReadingLine[]) {
  return lines.flatMap((line) => (line.kind === 'text' ? line.fragments : []));
}

it.each(['continuous', 'paragraphs'] as const)(
  'preserves every word and every ayah boundary when %s text wraps or a page appends',
  (mode) => {
    for (const width of [1, 12, 24, 100]) {
      const metrics = {
        width,
        measure: (word: string) => word.length,
        spaceWidth: 1,
        nonBreakingSpaceWidth: 1,
      };
      const full = layoutReadingLines(items, mode, metrics);
      let appended: ReadingLine[] = [];
      for (let count = 1; count <= items.length; count++) {
        appended = layoutReadingLines(items.slice(0, count), mode, metrics, {
          items: items.slice(0, count - 1),
          lines: appended,
        });
      }
      expect(appended).toEqual(full);
      items.forEach((item, index) => {
        if (item.kind === 'block') {
          expect(
            full.filter((line) => line.kind === 'block' && line.item === index)
          ).toHaveLength(1);
          return;
        }
        const pieces = fragments(full).filter(
          ({ item: itemIndex }) => itemIndex === index
        );
        expect(pieces.map(({ text }) => text).join(' ')).toBe(item.text);
        expect(pieces.filter(({ endsItem }) => endsItem)).toHaveLength(1);
        expect(pieces.at(-1)?.endsItem).toBe(true);
      });
    }
  }
);

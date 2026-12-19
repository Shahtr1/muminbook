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

it('reserves room for wider source markers and retains their saved positions', () => {
  const lines = layoutReadingLines(
    [
      {
        id: '1',
        kind: 'text',
        text: 'one two',
        marker: {
          width: 40,
          content: 'marker',
          source: { text: 'marker', fontSize: 48, inlinePadding: 3 },
        },
      },
    ],
    'continuous',
    {
      width: 50,
      fontSize: 6,
      measure: (word) => word.length,
      spaceWidth: 1,
      nonBreakingSpaceWidth: 1,
    }
  );

  expect(fragments(lines)).toMatchObject([
    { text: 'one', firstWord: 0, lastWord: 0, endsItem: false },
    { text: 'two', firstWord: 1, lastWord: 2, endsItem: true },
  ]);
});

it('keeps inline footnote markers at their source offsets when text wraps', () => {
  const lines = layoutReadingLines(
    [
      {
        id: '1',
        kind: 'text',
        text: 'one  two three',
        inlineMarkers: [
          { offset: 3, label: '1', content: '1' },
          { offset: 7, label: '2', content: '2' },
        ],
      },
    ],
    'paragraphs',
    {
      width: 8,
      measure: (word) => word.length,
      spaceWidth: 1,
      nonBreakingSpaceWidth: 1,
    }
  );
  expect(fragments(lines)).toMatchObject([
    { text: 'one', inlineMarkers: [{ index: 0, offset: 3 }] },
    { text: 'two', inlineMarkers: [{ index: 1, offset: 2 }] },
    { text: 'three' },
  ]);
});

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

it.each(['continuous', 'paragraphs'] as const)(
  'lays out prepended %s text exactly like a fresh layout at every split',
  (mode) => {
    const passages: ReadingFlowItem[] = [
      ...items,
      { id: 'centered', kind: 'text', text: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ', centered: true },
      { id: 'following', kind: 'text', text: 'ٱللَّهُ ٱلصَّمَدُ' },
    ];
    for (const width of [1, 12, 24, 100]) {
      const metrics = {
        width,
        measure: (word: string) => word.length,
        spaceWidth: 1,
        nonBreakingSpaceWidth: 1,
      };
      const full = layoutReadingLines(passages, mode, metrics);
      for (let split = 1; split < passages.length; split++) {
        const suffix = passages.slice(split);
        const previous = layoutReadingLines(suffix, mode, metrics);
        expect(
          layoutReadingLines(passages, mode, metrics, {
            items: suffix,
            lines: previous,
          })
        ).toEqual(full);
      }
    }
  }
);

it('reuses wrapped words after a chapter heading when earlier ayat arrive', () => {
  const measured: string[] = [];
  const metrics = {
    width: 24,
    measure(word: string) {
      measured.push(word);
      return word.length;
    },
    spaceWidth: 1,
    nonBreakingSpaceWidth: 1,
  };
  const suffix = items.slice(1);
  const previous = layoutReadingLines(suffix, 'continuous', metrics);
  measured.length = 0;
  layoutReadingLines(items, 'continuous', metrics, {
    items: suffix,
    lines: previous,
  });
  expect(measured).toEqual(
    items
      .slice(0, 2)
      .flatMap((item) => (item.kind === 'text' ? item.text.split(' ') : []))
  );
});

it('wraps enlarged Arabic quotations using their scaled font measurements', () => {
  const lines = layoutReadingLines(
    [
      {
        id: 'quote',
        kind: 'text',
        text: 'one two three',
        fontScale: 1.6,
        presentation: 'arabic',
        centered: true,
      },
    ],
    'paragraphs',
    {
      width: 10,
      measure: (word, _heading, scale = 1) => word.length * scale,
      spaceWidth: 1,
      nonBreakingSpaceWidth: 1,
    }
  );
  expect(lines).toHaveLength(3);
  expect(fragments(lines).map((fragment) => fragment.text)).toEqual([
    'one',
    'two',
    'three',
  ]);
});

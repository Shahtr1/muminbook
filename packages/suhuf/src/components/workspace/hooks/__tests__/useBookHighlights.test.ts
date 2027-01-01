// @vitest-environment jsdom
import { expect, it } from 'vitest';
import {
  highlightRange,
  visibleHighlight,
  positionAnnotationMarkers,
} from '../useBookHighlights';

it('anchors selected words across virtual reading fragments', () => {
  const first = document.createElement('span');
  first.textContent = 'Entirely';
  const second = document.createElement('span');
  second.textContent = 'Merciful';
  const parent = document.createElement('div');
  parent.append(first, second);
  const range = highlightRange([first, second], 'Entirely Merciful');
  expect(range?.startContainer).toBe(first.firstChild);
  expect(range?.endContainer).toBe(second.firstChild);
  expect(range?.endOffset).toBe(8);
});

it('keeps adjacent and overlapping annotation controls separate in a narrow reader', () => {
  const marker = { label: 'Ayah 1', x: 38, y: 12 };
  const placed = positionAnnotationMarkers(
    [
      { ...marker, id: 'comment', comment: 'Question' },
      { ...marker, id: 'highlight', comment: '' },
      { ...marker, id: 'second', comment: '', x: 42, y: 52 },
    ],
    30,
    4,
    { left: 0, right: 100 }
  );
  expect(placed).toHaveLength(3);
  expect(placed.map((item) => item.y)).toEqual([12, 12, 52]);
  for (const item of placed) {
    expect(item.x).toBeGreaterThanOrEqual(0);
    expect(item.x + item.width).toBeLessThanOrEqual(100);
    expect(item.y).toBeGreaterThanOrEqual(0);
    expect(item.y + 30).toBeLessThanOrEqual(100);
    for (const other of placed.filter((entry) => entry !== item)) {
      expect(
        item.x + item.width + 4 <= other.x ||
          other.x + other.width + 4 <= item.x ||
          item.y + 34 <= other.y ||
          other.y + 34 <= item.y
      ).toBe(true);
    }
  }
});

it('does not draw a mark on ambiguous or changed wording', () => {
  const part = document.createElement('span');
  part.textContent = 'Allah and Allah';
  expect(highlightRange([part], 'Allah')).toBeUndefined();
  expect(highlightRange([part], 'Merciful')).toBeUndefined();
});

it('positions only comment controls when deletion is unavailable', () => {
  const marker = { label: 'Ayah 1', x: 38, y: 12 };
  expect(
    positionAnnotationMarkers(
      [
        { ...marker, id: 'highlight', comment: '' },
        { ...marker, id: 'comment', comment: 'Question' },
      ],
      30,
      4,
      { left: 0, right: 80 },
      false
    )
  ).toEqual([{ ...marker, id: 'comment', comment: 'Question', width: 30 }]);
});

it('uses the saved position to mark repeated words in a virtualized passage', () => {
  const line = document.createElement('div');
  line.dataset.readingTextOffset = '40';
  line.textContent = 'Allah and Allah';
  expect(highlightRange([line], 'Allah', 50)?.startOffset).toBe(10);
  expect(highlightRange([line], 'Allah', 39)).toBeUndefined();
});

it('matches the source spacing and skips footnote labels when painting a mark', () => {
  const part = document.createElement('span');
  part.innerHTML =
    'The text<button data-reading-ayah-marker>1</button> continues';
  const range = highlightRange([part], 'text\ncontinues');
  expect(range?.startOffset).toBe(4);
  expect(range?.endContainer).toBe(part.lastChild);
  expect(range?.endOffset).toBe(10);
});

it('paints the mounted end of a wrapped annotation while its start is offscreen', () => {
  const line = document.createElement('span');
  line.dataset.readingTextOffset = '10';
  line.textContent = 'Merciful and Compassionate';
  const { ranges, start } = visibleHighlight([line], 'Entirely Merciful', 1);
  expect(ranges.map(String)).toEqual(['Merciful']);
  expect(start).toBeUndefined();
  expect(visibleHighlight([line], 'Entirely Different', 1).ranges).toEqual([]);
});

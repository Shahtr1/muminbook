// @vitest-environment jsdom
import { expect, it } from 'vitest';
import {
  highlightRange,
  positionAnnotationMarkers,
} from '../useBookHighlights';

it('anchors selected words across virtual reading fragments', () => {
  const first = document.createElement('span');
  first.textContent = 'Entirely ';
  const second = document.createElement('span');
  second.textContent = 'Merciful';
  const parent = document.createElement('div');
  parent.append(first, second);
  const range = highlightRange([first, second], 'Entirely Merciful');
  expect(range?.toString()).toBe('Entirely Merciful');
});

it('keeps adjacent and overlapping annotation controls separate in a narrow reader', () => {
  const marker = { label: 'Ayah 1', x: 38, y: 12 };
  const placed = positionAnnotationMarkers(
    [
      { ...marker, id: 'comment', comment: 'Question' },
      { ...marker, id: 'highlight', comment: '' },
      { ...marker, id: 'second', comment: '', x: 42 },
    ],
    30,
    4,
    { left: 0, top: 0, right: 100, bottom: 100 }
  );
  expect(placed).toHaveLength(3);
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
  const changed = document.createElement('span');
  changed.textContent = 'New introduction. Entirely Merciful';
  expect(highlightRange([changed], 'Entirely Merciful', 0)).toBeUndefined();
});

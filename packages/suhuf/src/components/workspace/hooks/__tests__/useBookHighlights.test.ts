// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { highlightRange } from '../useBookHighlights';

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

it('does not draw a mark on ambiguous or changed wording', () => {
  const part = document.createElement('span');
  part.textContent = 'Allah and Allah';
  expect(highlightRange([part], 'Allah')).toBeUndefined();
  expect(highlightRange([part], 'Merciful')).toBeUndefined();
  const changed = document.createElement('span');
  changed.textContent = 'New introduction. Entirely Merciful';
  expect(highlightRange([changed], 'Entirely Merciful', 0)).toBeUndefined();
});

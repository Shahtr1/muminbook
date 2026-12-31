import { expect, it } from 'vitest';
import { bookPagePreview } from '../bookPagePreview';

it('fills decorative pages with a bounded repeating excerpt', () => {
  expect(bookPagePreview('Sample text.')).toHaveLength(1400);
  expect(bookPagePreview('Sample text.')).toContain(
    'Sample text. Sample text.'
  );
  expect(bookPagePreview('Long commentary '.repeat(100_000))).toHaveLength(
    1400
  );
  expect(bookPagePreview('  ')).toBe('');
});

it('keeps a continuous Quran excerpt in order and stops at its preview limit', () => {
  const text = 'Ayat al-Kursi. Following ayah. ';
  expect(bookPagePreview(text, true)).toBe(text.trim());
  expect(bookPagePreview(text.repeat(200), true)).toBe(
    text.repeat(200).trim().slice(0, 3200)
  );
});

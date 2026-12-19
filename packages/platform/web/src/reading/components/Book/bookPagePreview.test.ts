import { expect, it } from 'vitest';
import { bookPagePreview } from './bookPagePreview';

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

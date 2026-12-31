import { expect, it } from 'vitest';
import {
  maxBookCommentLength,
  validateBookComment,
  validateUserText,
} from '../userText.js';

const options = { label: 'Title', maxLength: 5 };

it('requires visible text and enforces the configured length limit', () => {
  expect(validateUserText('    ', options)).toBe(
    'Title must contain visible text.'
  );
  expect(validateUserText('\u200d\u0301', options)).toBe(
    'Title must contain visible text.'
  );
  expect(validateUserText('abcde', options)).toBeUndefined();
  expect(validateUserText('abcdef', options)).toBe(
    'Title must be 5 characters or fewer.'
  );
});

it('allows multiline reading notes and rejects unsupported control characters', () => {
  expect(validateUserText('a\nb', options)).toBe(
    'Title contains unsupported control characters.'
  );
  expect(validateBookComment('Line one\r\nLine\ttwo')).toBeUndefined();
  expect(validateBookComment('Text\u0000')).toBe(
    'Comment contains unsupported control characters.'
  );
  expect(validateBookComment('x'.repeat(maxBookCommentLength + 1))).toMatch(
    /4000 characters/
  );
});

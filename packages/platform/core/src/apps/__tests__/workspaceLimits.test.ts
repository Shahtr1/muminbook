import { afterEach, expect, it } from 'vitest';
import {
  configureProductLimits,
  defaultProductLimits,
  maxDocumentLines,
  maxWindowTabs,
  productLimits,
  windowTabLimitMessage,
} from '../workspaceLimits.js';
import { countDocumentLines } from '../../nativeDocument.js';

afterEach(() => configureProductLimits());

it('updates the effective shared limits and messages together', () => {
  configureProductLimits({ maxWindowTabs: 7, maxDocumentLines: 150 });
  expect(maxWindowTabs).toBe(7);
  expect(windowTabLimitMessage).toContain('7 windows');
  expect(maxDocumentLines).toBe(150);
  expect(productLimits.maxSuhufFileTabs).toBe(
    defaultProductLimits.maxSuhufFileTabs
  );
  expect(() => configureProductLimits({ maxDocumentLines: -1 })).toThrow();
  expect(maxDocumentLines).toBe(150);
});

it('counts explicit lines even inside lists, headings and pasted text', () => {
  expect(
    countDocumentLines({
      type: 'doc',
      content: [
        { type: 'heading' },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'One\r\nTwo' },
            { type: 'hardBreak' },
          ],
        },
        {
          type: 'bulletList',
          content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }],
        },
      ],
    })
  ).toBe(5);
});

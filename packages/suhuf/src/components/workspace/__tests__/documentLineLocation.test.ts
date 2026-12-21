import { documentLocationMatches } from '@muminbook/core';
import { Editor } from '@tiptap/react';
import { afterEach, expect, it } from 'vitest';
import { documentContentExtensions } from '../documentContentExtensions';
import {
  documentLineCoordinates,
  documentLineLocation,
  documentLineRanges,
} from '../documentLineLocation';

const blockId = '3e497128-bfb2-46fb-915e-12efcb564ab1';
const editor = () =>
  new Editor({
    element: null,
    extensions: documentContentExtensions,
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { id: blockId },
          content: [
            { type: 'text', text: 'A😀B' },
            { type: 'hardBreak' },
            { type: 'text', text: 'tail' },
          ],
        },
        {
          type: 'paragraph',
          attrs: { id: '798cf6cb-9490-4432-b115-e76a8a090e6b' },
        },
        { type: 'horizontalRule' },
      ],
    },
  });
const editors: Editor[] = [];
afterEach(() => editors.splice(0).forEach((item) => item.destroy()));

it('numbers manual lines and counts Unicode columns across wrapped continuations', () => {
  const instance = editor();
  editors.push(instance);
  const rows = documentLineRanges(instance);
  expect(rows).toEqual([
    { position: 1, end: 5 },
    { position: 6, end: 10 },
    { position: 12, end: 12 },
    { position: 13, end: 13 },
  ]);
  expect(documentLineLocation(instance, rows, 1, 3)).toEqual({
    blockId,
    offset: 3,
    before: 'A😀',
    after: 'B\ntail',
  });
  expect(documentLineLocation(instance, rows, 2, 2)).toEqual({
    blockId,
    offset: 6,
    before: 'A😀B\nt',
    after: 'ail',
  });
  expect(documentLineCoordinates(instance, rows, 4)).toEqual({
    line: 1,
    column: 3,
  });
  expect(documentLineCoordinates(instance, rows, 7)).toEqual({
    line: 2,
    column: 2,
  });
  expect(documentLineCoordinates(instance, rows, 0)).toBeUndefined();
  expect(documentLineLocation(instance, rows, 3, 1)?.offset).toBe(0);
  expect(documentLineLocation(instance, rows, 4, 1)).toBeUndefined();
  expect(documentLineLocation(instance, rows, 1, 99)).toBeUndefined();
  expect(documentLineLocation(instance, rows, 1, 5)).toBeUndefined();
  expect(documentLineLocation(instance, rows, 1, 0)).toBeUndefined();
  expect(documentLineLocation(instance, rows, 0, 1)).toBeUndefined();
  expect(documentLineLocation(instance, rows, 1.5, 1)).toBeUndefined();
});

it('numbers pasted newlines, soft breaks, empty paragraphs and list items without using width', () => {
  const instance = editor();
  editors.push(instance);
  instance.commands.setContent({
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'a\nb\r\nc' }] },
      {
        type: 'paragraph',
        content: [{ type: 'hardBreak' }, { type: 'hardBreak' }],
      },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', text: 'A long sentence '.repeat(80) },
                ],
              },
            ],
          },
        ],
      },
    ],
  });
  const rows = documentLineRanges(instance);
  expect(rows).toHaveLength(7);
  expect(rows.slice(0, 3)).toEqual([
    { position: 1, end: 2 },
    { position: 3, end: 4 },
    { position: 6, end: 7 },
  ]);
  const last = rows[6];
  expect(documentLineCoordinates(instance, rows, last.position + 70)).toEqual({
    line: 7,
    column: 71,
  });
});

it('keeps locations through unrelated edits and rejects changed or removed context', () => {
  const instance = editor();
  editors.push(instance);
  const location = documentLineLocation(instance, [{ position: 1 }], 1, 3)!;
  const content = instance.getJSON();
  expect(documentLocationMatches(content, location)).toBe(true);
  const moved = {
    type: 'doc',
    content: [content.content![1], content.content![0]],
  };
  expect(documentLocationMatches(moved, location)).toBe(true);
  expect(
    documentLocationMatches(content, { ...location, after: 'changed' })
  ).toBe(false);
  expect(documentLocationMatches({ type: 'doc', content: [] }, location)).toBe(
    false
  );
});

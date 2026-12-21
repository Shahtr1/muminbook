import {
  documentBlock,
  documentBlockText,
  type DocumentAddress,
  type DocumentNode,
} from '@muminbook/core';
import type { Editor } from '@tiptap/react';

export function documentLineCoordinates(
  editor: Editor,
  rows: readonly { position: number }[],
  position: number
) {
  const index = rows.reduce(
    (last, row, index) => (row.position <= position ? index : last),
    -1
  );
  if (index < 0) return;
  return {
    line: index + 1,
    column:
      Array.from(
        editor.state.doc.textBetween(
          rows[index].position,
          position,
          undefined,
          '\ufffc'
        )
      ).length + 1,
  };
}

export function documentLineLocation(
  editor: Editor,
  rows: readonly { position: number }[],
  line: number,
  column: number
): DocumentAddress['location'] {
  if (!Number.isInteger(line) || !Number.isInteger(column) || column < 1)
    return;
  const row = rows[line - 1];
  if (!row) return;
  const start = editor.state.doc.resolve(row.position);
  if (!start.parent.isTextblock || typeof start.parent.attrs.id !== 'string')
    return;
  const end = Math.min(rows[line]?.position ?? start.end(), start.end());
  const text = editor.state.doc.textBetween(
    row.position,
    end,
    undefined,
    '\ufffc'
  );
  const characters = Array.from(text);
  if (column > characters.length + 1) return;
  const offset =
    row.position -
    start.start() +
    characters.slice(0, column - 1).join('').length;
  const blockId = start.parent.attrs.id as string;
  const block = documentBlock(editor.getJSON() as DocumentNode, blockId);
  if (!block) return;
  const original = documentBlockText(block);
  return {
    blockId,
    offset,
    before: original.slice(Math.max(0, offset - 24), offset),
    after: original.slice(offset, offset + 48),
  };
}

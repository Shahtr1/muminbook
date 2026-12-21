import {
  documentBlock,
  documentBlockText,
  type DocumentAddress,
  type DocumentNode,
} from '@muminbook/core';
import type { Editor } from '@tiptap/react';

export function documentLineRanges(editor: Editor) {
  const lines: { position: number; end: number }[] = [];
  editor.state.doc.descendants((node, position) => {
    if (node.type.name === 'horizontalRule')
      lines.push({ position, end: position });
    if (!node.isTextblock) return;
    let start = position + 1;
    node.forEach((child, offset) => {
      const at = position + 1 + offset;
      if (child.type.name === 'hardBreak') {
        lines.push({ position: start, end: at });
        start = at + child.nodeSize;
      }
      if (child.isText) {
        const text = child.text ?? '';
        for (let index = 0; index < text.length; index++) {
          if (text[index] !== '\n' && text[index] !== '\r') continue;
          lines.push({ position: start, end: at + index });
          if (text[index] === '\r' && text[index + 1] === '\n') index++;
          start = at + index + 1;
        }
      }
    });
    lines.push({ position: start, end: position + 1 + node.content.size });
    return false;
  });
  return lines;
}

export function documentLineCoordinates(
  editor: Editor,
  rows: readonly { position: number; end?: number }[],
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
  rows: readonly { position: number; end?: number }[],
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
  const end =
    row.end ?? Math.min(rows[line]?.position ?? start.end(), start.end());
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

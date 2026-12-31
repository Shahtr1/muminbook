import type { Editor } from '@tiptap/react';
import { useEffect, useState, type RefObject } from 'react';
import {
  documentLineCoordinates,
  documentLineRanges,
} from '../documentLineLocation';

function lineOffsets(editor: Editor, canvas: HTMLElement) {
  const origin = canvas.getBoundingClientRect().top;
  const scale =
    Number(
      getComputedStyle(canvas).getPropertyValue('--document-text-scale')
    ) || 1;
  const rows: {
    top: number;
    height: number;
    numberHeight: number;
    fontSize: number;
    position: number;
    end: number;
  }[] = [];
  const lines = documentLineRanges(editor);
  for (const [index, line] of lines.entries()) {
    const resolved = editor.state.doc.resolve(line.position);
    const block = resolved.parent.isTextblock
      ? editor.view.nodeDOM(resolved.before())
      : editor.view.nodeDOM(line.position);
    if (!(block instanceof HTMLElement)) continue;
    const bounds = block.getBoundingClientRect();
    if (bounds.height < 1) continue;
    const point = editor.view.coordsAtPos(line.position, 1);
    const at = editor.view.domAtPos(line.position);
    const element =
      at.node instanceof HTMLElement
        ? at.node
        : (at.node.parentElement ?? block);
    const computed = getComputedStyle(element);
    const first = resolved.parent.childAfter(resolved.parentOffset).node;
    const markedSize = first?.marks.find(
      (mark) => mark.type.name === 'textStyle'
    )?.attrs.fontSize;
    const fontSize =
      typeof markedSize === 'number'
        ? markedSize * scale
        : Number.parseFloat(computed.fontSize) || 16;
    const numberHeight =
      typeof markedSize === 'number'
        ? fontSize * 1.65
        : Number.parseFloat(computed.lineHeight) || fontSize * 1.65;
    const top = Math.max(
      bounds.top,
      (point.top + point.bottom - numberHeight) / 2
    );
    const next = lines[index + 1];
    const bottom =
      next && next.position <= resolved.end()
        ? (() => {
            const nextPoint = editor.view.coordsAtPos(next.position, 1);
            return (nextPoint.top + nextPoint.bottom - numberHeight) / 2;
          })()
        : bounds.bottom;
    rows.push({
      ...line,
      top: top - origin,
      height: Math.max(numberHeight, bottom - top),
      numberHeight,
      fontSize,
    });
  }
  return rows;
}

export function useDocumentLineGuides(
  editor: Editor | null,
  canvas: RefObject<HTMLElement | null>
) {
  const [rows, setRows] = useState<ReturnType<typeof lineOffsets>>([]);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  useEffect(() => {
    const surface = canvas.current;
    if (!editor || !surface) return;
    let frame = 0;
    let disposed = false;
    const schedule = () => {
      if (disposed || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (
          disposed ||
          editor.isDestroyed ||
          !surface.contains(editor.view.dom)
        )
          return;
        const next = lineOffsets(editor, surface);
        const position = documentLineCoordinates(
          editor,
          next,
          editor.state.selection.head
        ) ?? { line: 1, column: 1 };
        setCursor((previous) =>
          previous.line === position.line && previous.column === position.column
            ? previous
            : position
        );
        setRows((previous) =>
          previous.length === next.length &&
          previous.every(
            (row, index) =>
              row.top === next[index].top &&
              row.height === next[index].height &&
              row.numberHeight === next[index].numberHeight &&
              row.end === next[index].end &&
              row.fontSize === next[index].fontSize &&
              row.position === next[index].position
          )
            ? previous
            : next
        );
      });
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(surface);
    let editorElement: HTMLElement | undefined;
    const stopObservingEditor = () => {
      if (editorElement) observer.unobserve(editorElement);
      editorElement = undefined;
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const observeEditor = () => {
      if (editor.isDestroyed) return;
      editorElement = editor.view.dom;
      observer.observe(editorElement);
      schedule();
    };
    editor.on('mount', observeEditor);
    editor.on('unmount', stopObservingEditor);
    observeEditor();
    // Resizing a wrap, loading a font, or applying a non-emitting saved revision can move lines.
    editor.on('transaction', schedule);
    void surface.ownerDocument.fonts?.ready.then(schedule);
    return () => {
      disposed = true;
      editor.off('mount', observeEditor);
      editor.off('unmount', stopObservingEditor);
      observer.disconnect();
      editor.off('transaction', schedule);
      cancelAnimationFrame(frame);
    };
  }, [canvas, editor]);
  return { rows, cursor };
}

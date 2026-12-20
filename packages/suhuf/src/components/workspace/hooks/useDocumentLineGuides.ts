import type { Editor } from '@tiptap/react';
import { useEffect, useState, type RefObject } from 'react';

function lineOffsets(editor: Editor, canvas: HTMLElement) {
  const origin = canvas.getBoundingClientRect().top;
  const rows: {
    top: number;
    height: number;
    fontSize: number;
    position: number;
  }[] = [];
  for (const block of canvas.querySelectorAll<HTMLElement>(
    '.tiptap p, .tiptap h1, .tiptap h2, .tiptap h3, .tiptap hr'
  )) {
    const bounds = block.getBoundingClientRect();
    const computed = getComputedStyle(block);
    const fontSize = Number.parseFloat(computed.fontSize) || 16;
    const lineHeight =
      Number.parseFloat(computed.lineHeight) || bounds.height || 1;
    if (bounds.height < 1) continue;
    const start = editor.view.posAtDOM(block, 0);
    const end = editor.view.posAtDOM(block, block.childNodes.length);
    const measured: { top: number; height: number; fontSize: number }[] = [];
    if (block.querySelector('span[style]')) {
      const walker = canvas.ownerDocument.createTreeWalker(
        block,
        NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
      );
      const fragments: { top: number; bottom: number; fontSize: number }[] = [];
      const range = canvas.ownerDocument.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (
          node.nodeType !== Node.TEXT_NODE &&
          !(node instanceof HTMLBRElement)
        )
          continue;
        const element =
          node instanceof HTMLElement ? node : node.parentElement!;
        const size =
          Number.parseFloat(getComputedStyle(element).fontSize) || fontSize;
        range.selectNodeContents(node);
        if (node instanceof HTMLBRElement) range.selectNode(node);
        for (const rect of range.getClientRects()) {
          if (rect.height)
            fragments.push({
              top: rect.top - origin,
              bottom: rect.bottom - origin,
              fontSize: size,
            });
        }
      }
      const bands: typeof fragments = [];
      for (const fragment of fragments.sort((a, b) => a.top - b.top)) {
        const last = bands.at(-1);
        if (
          last &&
          Math.min(last.bottom, fragment.bottom) >
            Math.max(last.top, fragment.top)
        ) {
          last.bottom = Math.max(last.bottom, fragment.bottom);
          last.top = Math.min(last.top, fragment.top);
          last.fontSize = Math.max(last.fontSize, fragment.fontSize);
        } else bands.push({ ...fragment });
      }
      let top = bounds.top - origin;
      for (const [index, band] of bands.entries()) {
        const next = bands[index + 1];
        const bottom = next
          ? (band.bottom + next.top) / 2
          : bounds.bottom - origin;
        measured.push({
          top,
          height: Math.max(1, bottom - top),
          fontSize: band.fontSize,
        });
        top = bottom;
      }
    }
    if (!measured.length) {
      const count =
        block.tagName === 'HR'
          ? 1
          : Math.max(1, Math.round(bounds.height / lineHeight));
      for (let line = 0; line < count; line++) {
        measured.push({
          top: bounds.top - origin + line * lineHeight,
          height: lineHeight,
          fontSize,
        });
      }
    }
    for (const [index, row] of measured.entries()) {
      let position = start;
      if (index > 0 && start < end) {
        let low = start;
        let high = end;
        while (low < high) {
          const middle = Math.floor((low + high) / 2);
          const point = editor.view.coordsAtPos(middle, 1);
          if ((point.top + point.bottom) / 2 - origin < row.top)
            low = middle + 1;
          else high = middle;
        }
        position = low;
      }
      rows.push({ ...row, position });
    }
  }
  return rows;
}

function cursorPosition(
  editor: Editor,
  surface: HTMLElement,
  rows: ReturnType<typeof lineOffsets>
) {
  if (!rows.length) return { line: 1, column: 1 };
  const { $head } = editor.state.selection;
  const origin = surface.getBoundingClientRect().top;
  const point = editor.view.coordsAtPos($head.pos);
  const middle = (point.top + point.bottom) / 2 - origin;
  const nextRow = rows.findIndex((row) => row.top > middle);
  const line = nextRow < 0 ? rows.length : Math.max(1, nextRow);
  const start = Math.min($head.pos, rows[line - 1].position);
  const prefix = editor.state.doc.textBetween(
    start,
    $head.pos,
    undefined,
    '\n'
  );
  return { line, column: Array.from(prefix).length + 1 };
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
        const position = cursorPosition(editor, surface, next);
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

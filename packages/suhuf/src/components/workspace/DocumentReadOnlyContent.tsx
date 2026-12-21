import { Box } from '@chakra-ui/react';
import type {
  DocumentAddress,
  DocumentCitationAddress,
  DocumentNode,
} from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useRef, type RefObject, type UIEventHandler } from 'react';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { DocumentCanvas } from './DocumentCanvas';
import { documentContentExtensions } from './documentContentExtensions';
import { useDocumentLineGuides } from './hooks/useDocumentLineGuides';
import { useDocumentTypography } from './hooks/useDocumentTypography';
import { citationFromControl, citationControlRect } from './documentCitation';
import {
  documentLineCoordinates,
  documentLineLocation,
} from './documentLineLocation';

export function DocumentReadOnlyContent({
  content,
  onCitationOpen,
  onContentRendered,
  reader,
  locationRequest,
  onLocationSelect,
}: {
  content: DocumentNode;
  onCitationOpen?: (address: DocumentCitationAddress, rect?: DOMRect) => void;
  onContentRendered?: (content: DocumentNode) => void;
  onLocationSelect?: (line: number, column: number) => void;
  locationRequest?: {
    line: number;
    column: number;
    onResolve: (location: DocumentAddress['location']) => void;
  };
  reader?: {
    viewport: RefObject<HTMLDivElement | null>;
    targetBlockId?: string;
    targetOffset?: number;
    jumpToTarget?: boolean;
    onScroll?: UIEventHandler<HTMLDivElement>;
  };
}) {
  const typography = useDocumentTypography();
  const { surface } = useSemanticColors();
  const canvas = useRef<HTMLDivElement>(null);
  const jumped = useRef(false);
  const editor = useEditor({
    extensions: documentContentExtensions,
    content,
    editable: false,
    textDirection: 'auto',
    editorProps: {
      attributes: {
        role: 'document',
        'aria-label': 'Saved document text',
        tabindex: '-1',
      },
    },
  });
  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(content, { emitUpdate: false });
    onContentRendered?.(content);
  }, [editor, content, onContentRendered]);
  const { rows } = useDocumentLineGuides(reader ? editor : null, canvas);
  let targetPosition: number | undefined;
  if (reader?.targetBlockId && editor)
    editor.state.doc.descendants((node, position) => {
      if (
        node.isTextblock &&
        node.attrs.id === reader.targetBlockId &&
        (reader.targetOffset ?? 0) <= node.content.size
      )
        targetPosition = position + 1 + (reader.targetOffset ?? 0);
    });
  const activeIndex =
    targetPosition === undefined
      ? -1
      : rows.reduce(
          (last, row, index) =>
            row.position <= (targetPosition ?? -1) ? index : last,
          -1
        );
  const jumpToTarget = reader?.jumpToTarget;
  const readerViewport = reader?.viewport;
  useEffect(() => {
    if (
      !jumpToTarget ||
      jumped.current ||
      !editor ||
      !rows.length ||
      targetPosition === undefined ||
      !readerViewport?.current
    )
      return;
    const viewport = readerViewport.current;
    if (!viewport.clientHeight) return;
    const point = editor.view.coordsAtPos(targetPosition);
    viewport.scrollTop += point.top - viewport.getBoundingClientRect().top;
    jumped.current = true;
  }, [editor, rows, targetPosition, readerViewport, jumpToTarget]);
  const requestedLine = locationRequest?.line;
  const requestedColumn = locationRequest?.column;
  const onResolve = locationRequest?.onResolve;
  useEffect(() => {
    const surface = canvas.current;
    if (!editor || !surface || !onLocationSelect) return;
    const owner = surface.ownerDocument;
    const selectLocation = () => {
      const selection = owner.getSelection();
      if (
        !selection ||
        selection.isCollapsed ||
        !selection.rangeCount ||
        editor.isDestroyed
      )
        return;
      const range = selection.getRangeAt(0);
      if (
        !editor.view.dom.contains(range.startContainer) ||
        !editor.view.dom.contains(range.endContainer)
      )
        return;
      const position = editor.view.posAtDOM(
        range.startContainer,
        range.startOffset
      );
      const coordinates = documentLineCoordinates(editor, rows, position);
      if (coordinates) onLocationSelect(coordinates.line, coordinates.column);
    };
    owner.addEventListener('selectionchange', selectLocation);
    return () => owner.removeEventListener('selectionchange', selectLocation);
  }, [editor, rows, onLocationSelect]);
  useEffect(() => {
    if (!editor || requestedLine === undefined || requestedColumn === undefined)
      return;
    onResolve?.(
      documentLineLocation(editor, rows, requestedLine, requestedColumn)
    );
    const row = rows[requestedLine - 1];
    const selection = canvas.current?.ownerDocument.getSelection();
    const selectingPreview =
      selection &&
      !selection.isCollapsed &&
      selection.anchorNode &&
      canvas.current?.contains(selection.anchorNode);
    if (row && reader?.viewport.current && !selectingPreview)
      reader.viewport.current.scrollTop = row.top;
  }, [
    editor,
    rows,
    requestedLine,
    requestedColumn,
    onResolve,
    reader?.viewport,
  ]);
  const documentContent = (
    <EditorContent
      editor={editor}
      data-document-content=""
      onClick={(event) => {
        const address = citationFromControl(event.target);
        if (address)
          onCitationOpen?.(address, citationControlRect(event.target));
      }}
      onKeyDown={(event) => {
        if (
          event.key !== 'Enter' ||
          !(event.target instanceof HTMLElement) ||
          event.target.getAttribute('role') !== 'link'
        )
          return;
        const address = citationFromControl(event.target);
        if (address) {
          event.preventDefault();
          onCitationOpen?.(address, citationControlRect(event.target));
        }
      }}
    />
  );
  if (reader)
    return (
      <Box
        ref={reader.viewport}
        flex="1"
        minH="0"
        minW="0"
        overflow="auto"
        bg={surface.content}
        className={suhufScrollbarClassName}
        onScroll={reader.onScroll}
      >
        <DocumentCanvas
          canvas={canvas}
          rows={rows}
          activeLine={
            locationRequest
              ? rows[locationRequest.line - 1]
                ? locationRequest.line
                : undefined
              : activeIndex < 0
                ? undefined
                : activeIndex + 1
          }
          numbers
          shading
        >
          {documentContent}
        </DocumentCanvas>
      </Box>
    );
  return (
    <Box
      css={{
        ...typography,
        '& .tiptap': {
          outline: 'none',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          lineHeight: '1.65',
          minHeight: '100%',
          cursor: 'text',
        },
        '& .tiptap:focus, & .tiptap:focus-visible': {
          outline: 'none',
          boxShadow: 'none',
        },
        '& .tiptap > * + *': { marginTop: '2' },
      }}
    >
      {documentContent}
    </Box>
  );
}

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
import {
  citationFromControl,
  citationControlRect,
  DocumentSourceLinkContext,
} from './documentCitation';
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
    location?: DocumentAddress['location'];
    onCoordinatesChange?: (line: number, column: number) => void;
    onResolve: (location: DocumentAddress['location']) => void;
  };
  reader?: {
    viewport: RefObject<HTMLDivElement | null>;
    background?: string;
    textScale?: number;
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
  useEffect(() => {
    if (!editor || !onCitationOpen) return;
    const open = (event: Event) => {
      const { address, rect } = (
        event as CustomEvent<{
          address: DocumentCitationAddress;
          rect: DOMRect;
        }>
      ).detail;
      onCitationOpen(address, rect);
    };
    editor.view.dom.addEventListener('document-quotation-open', open);
    return () =>
      editor.view.dom.removeEventListener('document-quotation-open', open);
  }, [editor, onCitationOpen]);
  const { rows } = useDocumentLineGuides(reader ? editor : null, canvas);
  let targetPosition: number | undefined;
  const targetBlockId =
    locationRequest?.location?.blockId ?? reader?.targetBlockId;
  const targetOffset =
    locationRequest?.location?.offset ?? reader?.targetOffset ?? 0;
  if (targetBlockId && editor)
    editor.state.doc.descendants((node, position) => {
      if (
        node.isTextblock &&
        node.attrs.id === targetBlockId &&
        targetOffset <= node.content.size
      )
        targetPosition = position + 1 + targetOffset;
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
  const stableLocation = locationRequest?.location;
  const onCoordinatesChange = locationRequest?.onCoordinatesChange;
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
    if (stableLocation) {
      // Keep the selected text offset fixed while its manual line is edited.
      if (targetPosition === undefined) return;
      const coordinates = documentLineCoordinates(editor, rows, targetPosition);
      if (
        coordinates &&
        (coordinates.line !== requestedLine ||
          coordinates.column !== requestedColumn)
      )
        onCoordinatesChange?.(coordinates.line, coordinates.column);
      return;
    }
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
    stableLocation,
    targetPosition,
    onCoordinatesChange,
    reader?.viewport,
  ]);
  const documentContent = (
    <DocumentSourceLinkContext.Provider
      value={(address, trigger) =>
        onCitationOpen?.(address, trigger.getBoundingClientRect())
      }
    >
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
    </DocumentSourceLinkContext.Provider>
  );
  if (reader)
    return (
      <Box
        ref={reader.viewport}
        flex="1"
        minH="0"
        minW="0"
        overflow="auto"
        bg={reader.background ?? surface.content}
        className={suhufScrollbarClassName}
        onScroll={reader.onScroll}
      >
        <DocumentCanvas
          canvas={canvas}
          rows={rows}
          textScale={reader.textScale}
          activeLine={
            locationRequest && !stableLocation
              ? rows[locationRequest.line - 1]
                ? locationRequest.line
                : undefined
              : activeIndex < 0
                ? undefined
                : activeIndex + 1
          }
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

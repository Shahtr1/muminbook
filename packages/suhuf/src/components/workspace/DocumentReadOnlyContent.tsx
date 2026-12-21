import { Box } from '@chakra-ui/react';
import type { DocumentCitationAddress, DocumentNode } from '@muminbook/core';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useRef, type RefObject, type UIEventHandler } from 'react';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { DocumentCanvas } from './DocumentCanvas';
import { documentContentExtensions } from './documentContentExtensions';
import { useDocumentLineGuides } from './hooks/useDocumentLineGuides';
import { useDocumentTypography } from './hooks/useDocumentTypography';
import { citationFromControl, citationControlRect } from './documentCitation';
import { suhufConnectionTargetColor } from '../../suhufColors';

export function DocumentReadOnlyContent({
  content,
  onCitationOpen,
  onContentRendered,
  reader,
}: {
  content: DocumentNode;
  onCitationOpen?: (address: DocumentCitationAddress, rect?: DOMRect) => void;
  onContentRendered?: (content: DocumentNode) => void;
  reader?: {
    viewport: RefObject<HTMLDivElement | null>;
    targetBlockId?: string;
    onScroll?: UIEventHandler<HTMLDivElement>;
  };
}) {
  const typography = useDocumentTypography();
  const { surface } = useSemanticColors();
  const canvas = useRef<HTMLDivElement>(null);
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
        css={
          reader.targetBlockId
            ? {
                [`& .tiptap [data-id="${CSS.escape(reader.targetBlockId)}"]`]: {
                  color: suhufConnectionTargetColor,
                },
              }
            : undefined
        }
        className={suhufScrollbarClassName}
        onScroll={reader.onScroll}
      >
        <DocumentCanvas canvas={canvas} rows={rows} numbers shading>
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

import { Box } from '@chakra-ui/react';
import type { BookPassageAddress, DocumentNode } from '@muminbook/core';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect } from 'react';
import { documentContentExtensions } from './documentContentExtensions';
import { useDocumentTypography } from './hooks/useDocumentTypography';
import { citationFromControl } from './documentCitation';

export function DocumentReadOnlyContent({
  content,
  onCitationOpen,
  onContentRendered,
}: {
  content: DocumentNode;
  onCitationOpen?: (address: BookPassageAddress) => void;
  onContentRendered?: (content: DocumentNode) => void;
}) {
  const typography = useDocumentTypography();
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
  return (
    <Box
      onClick={(event) => {
        const address = citationFromControl(event.target);
        if (address) onCitationOpen?.(address);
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
          onCitationOpen?.(address);
        }
      }}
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
      <EditorContent editor={editor} />
    </Box>
  );
}

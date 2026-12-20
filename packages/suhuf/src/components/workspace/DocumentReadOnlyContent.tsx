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
}: {
  content: DocumentNode;
  onCitationOpen?: (address: BookPassageAddress) => void;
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
    editor?.commands.setContent(content, { emitUpdate: false });
  }, [editor, content]);
  return (
    <Box
      onClick={(event) => {
        const address = citationFromControl(event.target);
        if (address) onCitationOpen?.(address);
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

import { Box } from '@chakra-ui/react';
import type { DocumentNode } from '@muminbook/core';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect } from 'react';
import { documentContentExtensions } from './documentContentExtensions';
import { useDocumentTypography } from './hooks/useDocumentTypography';

export function DocumentReadOnlyContent({
  content,
}: {
  content: DocumentNode;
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

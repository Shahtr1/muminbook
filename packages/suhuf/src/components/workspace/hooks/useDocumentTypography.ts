import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function useDocumentTypography() {
  const { border, brand, text } = useSemanticColors();
  return {
    '& .tiptap p, & .tiptap h1, & .tiptap h2, & .tiptap h3': {
      lineHeight: '1.65',
    },
    '& h1, & h2, & h3': { fontWeight: 'semibold' },
    '& h1': { fontSize: 'xl' },
    '& h2': { fontSize: 'lg' },
    '& h3': { fontSize: 'md' },
    '& ul, & ol': { paddingInlineStart: '6' },
    '& ul': { listStyleType: 'disc' },
    '& ol': { listStyleType: 'decimal' },
    '& blockquote': {
      borderInlineStartWidth: '2px',
      borderColor: border.default,
      paddingInlineStart: '3',
      color: text.secondary,
    },
    '& hr': { borderColor: border.default, marginBlock: '2' },
    '& a': { textDecoration: 'underline' },
    '& button[data-document-citation]': {
      color: brand.primary,
      textDecoration: 'underline',
      textAlign: 'start',
      cursor: 'pointer',
    },
    '& mark, & .suhuf-find-match': {
      bg: 'yellow.300',
      color: 'gray.950',
    },
    '& .suhuf-find-current': { bg: 'orange.300', color: 'gray.950' },
  } as const;
}

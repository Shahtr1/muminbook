import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function useDocumentTypography() {
  const { border, brand, text } = useSemanticColors();
  return {
    '& .tiptap p, & .tiptap h1, & .tiptap h2, & .tiptap h3': {
      lineHeight: '1.65',
    },
    '& h1, & h2, & h3': { fontWeight: 'semibold' },
    '& h1': { fontSize: 'calc(1.25rem * var(--document-text-scale, 1))' },
    '& h2': { fontSize: 'calc(1.125rem * var(--document-text-scale, 1))' },
    '& h3': { fontSize: 'calc(1rem * var(--document-text-scale, 1))' },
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
    '& [data-document-citation]': {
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

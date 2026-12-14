import type { FileTreeAppearance } from '@muminbook/web/ui/file-tree/FileTree';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function useExplorerFileTreeAppearance(): FileTreeAppearance {
  const { state } = useSemanticColors();

  return {
    rowHeight: 38,
    fileIndent: '16px',
    row: { p: 2, borderRadius: 'sm', _hover: { bg: state.hoverSurface } },
  };
}

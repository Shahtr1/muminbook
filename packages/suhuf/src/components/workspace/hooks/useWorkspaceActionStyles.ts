import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { workspaceHeaderActionWidth } from '../workspaceAppearance';

export function useWorkspaceActionStyles(close = false) {
  const { icon, border, text } = useSemanticColors();
  return {
    ...windowTabActionStyles,
    w: {
      base: `${workspaceHeaderActionWidth.base}px`,
      md: `${workspaceHeaderActionWidth.md}px`,
    },
    color: icon.default,
    _hover: { bg: icon.hover, color: close ? border.error : text.primary },
  } as const;
}

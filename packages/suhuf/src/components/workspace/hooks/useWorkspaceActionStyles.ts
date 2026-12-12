import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function useWorkspaceActionStyles(close = false) {
  const { icon, border, text } = useSemanticColors();
  return {
    ...windowTabActionStyles,
    w: { base: '26px', md: '32px' },
    color: icon.default,
    _hover: { bg: icon.hover, color: close ? border.error : text.primary },
  } as const;
}

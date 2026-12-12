import type { SystemStyleObject } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function useWorkspaceTabBar(): SystemStyleObject {
  const { surface, icon, text } = useSemanticColors();

  return {
    bg: surface.base,
    ps: '4px',
    boxShadow: `inset 0 -1px ${surface.gutter}`,
    '& [data-workspace-tab]': {
      display: 'inline-flex',
      alignItems: 'center',
      flexShrink: 0,
      h: '36px',
      minH: '36px',
      px: 'clamp(0px, calc((100cqw - 10px) / 2), 10px)',
      fontSize: 'xs',
      whiteSpace: 'nowrap',
      color: icon.default,
      borderWidth: '1px',
      borderColor: 'transparent',
      borderRadius: '8px 8px 0 0',
      _hover: { color: text.primary },
    },
    '& [data-workspace-tab][aria-selected=true]': {
      bg: surface.content,
      color: text.primary,
      borderColor: surface.gutter,
      borderBottomColor: surface.content,
    },
  };
}

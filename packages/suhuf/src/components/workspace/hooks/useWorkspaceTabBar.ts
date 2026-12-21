import type { SystemStyleObject } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useSuhufTabTextStyles } from './useSuhufTabTextStyles';

export function useWorkspaceTabBar({
  divider = true,
}: { divider?: boolean } = {}): SystemStyleObject {
  const { surface } = useSemanticColors();
  const tabText = useSuhufTabTextStyles();

  return {
    bg: surface.base,
    ps: '4px',
    boxShadow: divider ? `inset 0 -1px ${surface.gutter}` : 'none',
    '& [data-workspace-tab]': {
      display: 'inline-flex',
      alignItems: 'center',
      flexShrink: 0,
      h: '36px',
      minH: '36px',
      px: 'clamp(0px, calc((100cqw - 10px) / 2), 10px)',
      fontSize: 'xs',
      whiteSpace: 'nowrap',
      ...tabText,
      borderWidth: '1px',
      borderColor: 'transparent',
      borderRadius: '8px 8px 0 0',
    },
    '& [data-workspace-tab][aria-selected=true]': {
      bg: surface.content,
      borderColor: surface.gutter,
      borderBottomColor: surface.content,
    },
  };
}

import { PaneResizeHandle } from '@muminbook/web/ui/PaneResizeHandle';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ComponentProps } from 'react';
import { suhufActiveAccent } from '../../suhufIdentity';
import { workspaceGutter } from './workspaceAppearance';

export function WorkspaceResizeHandle(
  props: Omit<
    ComponentProps<typeof PaneResizeHandle>,
    'thickness' | 'gripColor' | 'activeColor'
  >
) {
  const { icon } = useSemanticColors();
  return (
    <PaneResizeHandle
      {...props}
      thickness={workspaceGutter}
      gripColor={icon.default}
      activeColor={suhufActiveAccent}
    />
  );
}

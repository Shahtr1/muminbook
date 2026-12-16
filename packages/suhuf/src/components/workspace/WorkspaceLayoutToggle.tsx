import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ComponentType } from 'react';
import { WorkspaceAction } from './WorkspaceAction';
import { workspaceWindowHeaderAction } from './workspaceAppearance';

export function WorkspaceLayoutToggle({
  label,
  icon: Icon,
  pressed,
  inWindowHeader = true,
  onToggle,
}: {
  label: string;
  icon: ComponentType<IconProps>;
  pressed?: boolean;
  inWindowHeader?: boolean;
  onToggle: () => void;
}) {
  const { text } = useSemanticColors();
  return (
    <WorkspaceAction
      label={label}
      windowHeaderControl={inWindowHeader}
      aria-pressed={Boolean(pressed)}
      css={{
        ...(inWindowHeader && workspaceWindowHeaderAction),
        _hover: { bg: 'transparent' },
        _pressed: { color: text.primary },
      }}
      icon={<Icon activeColor="currentColor" active={pressed} />}
      onClick={onToggle}
    />
  );
}

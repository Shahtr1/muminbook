import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ComponentType } from 'react';
import { WorkspaceAction } from './WorkspaceAction';

export function WorkspaceLayoutToggle({
  label,
  icon: Icon,
  pressed,
  compact = true,
  onToggle,
}: {
  label: string;
  icon: ComponentType<IconProps>;
  pressed?: boolean;
  compact?: boolean;
  onToggle: () => void;
}) {
  const { text } = useSemanticColors();
  return (
    <WorkspaceAction
      label={label}
      aria-pressed={Boolean(pressed)}
      css={{
        ...(compact && { w: '20px', h: '20px' }),
        _hover: { bg: 'transparent' },
        _pressed: { color: text.primary },
      }}
      icon={<Icon activeColor="currentColor" active={pressed} />}
      onClick={onToggle}
    />
  );
}

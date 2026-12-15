import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufActiveAccent } from '../../suhufIdentity';
import { FollowRecitationIcon } from '../icons/FollowRecitationIcon';
import { WorkspaceAction } from '../workspace/WorkspaceAction';

export function FollowRecitationButton({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  const { icon } = useSemanticColors();
  return (
    <WorkspaceAction
      label="Follow recitation"
      aria-pressed={enabled}
      icon={FollowRecitationIcon}
      css={{ _pressed: { bg: icon.hover, color: suhufActiveAccent } }}
      onClick={onToggle}
    />
  );
}

import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { ReadingToolbarsIcon } from '../icons/ReadingToolbarsIcon';
import { WorkspaceAction } from './WorkspaceAction';

export function ReadingToolbarsToggle({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  const { icon } = useSemanticColors();

  return (
    <WorkspaceAction
      label="Reading toolbars"
      icon={ReadingToolbarsIcon}
      aria-pressed={visible}
      onClick={onToggle}
      css={{
        h: '28px',
        '&[aria-pressed="true"]': { bg: icon.hover, color: icon.active },
      }}
    />
  );
}

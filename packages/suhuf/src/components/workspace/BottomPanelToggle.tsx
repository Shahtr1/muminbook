import { LuChevronDown, LuChevronUp } from 'react-icons/lu';
import { WorkspaceAction } from './WorkspaceAction';

export function BottomPanelToggle({
  expanded,
  controls,
  onToggle,
}: {
  expanded: boolean;
  controls: string;
  onToggle: () => void;
}) {
  return (
    <WorkspaceAction
      label={expanded ? 'Collapse bottom panel' : 'Expand bottom panel'}
      icon={expanded ? LuChevronDown : LuChevronUp}
      aria-expanded={expanded}
      aria-controls={controls}
      onClick={onToggle}
    />
  );
}

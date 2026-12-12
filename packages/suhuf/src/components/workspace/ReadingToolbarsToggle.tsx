import {
  HiddenReadingToolbarsIcon,
  ReadingToolbarsIcon,
} from '../icons/ReadingToolbarsIcon';
import { WorkspaceAction } from './WorkspaceAction';

export function ReadingToolbarsToggle({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <WorkspaceAction
      label="Reading toolbars"
      icon={visible ? ReadingToolbarsIcon : HiddenReadingToolbarsIcon}
      aria-pressed={visible}
      onClick={onToggle}
      css={{ h: '28px' }}
    />
  );
}

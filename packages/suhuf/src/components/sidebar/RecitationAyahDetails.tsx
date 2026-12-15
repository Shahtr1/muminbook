import { ReadingPassageNumber } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { WorkspaceAction } from '../workspace/WorkspaceAction';
import { JumpToAyahIcon } from '../icons/JumpToAyahIcon';

export function RecitationAyahDetails({
  surah,
  ayah,
  onJump,
}: {
  surah: number;
  ayah: number;
  onJump?: () => void;
}) {
  const { icon } = useSemanticColors();
  return (
    <>
      <ReadingPassageNumber surah={surah} ayah={ayah} color={icon.active} />
      {onJump && (
        <WorkspaceAction
          label="Jump to recitation ayah"
          tooltip="Jump to the current ayah"
          icon={JumpToAyahIcon}
          onClick={onJump}
        />
      )}
    </>
  );
}

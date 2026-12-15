import { Box } from '@chakra-ui/react';
import { ReadingPassageNumber } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { WorkspaceAction } from '../workspace/WorkspaceAction';
import { JumpToAyahIcon } from '../icons/JumpToAyahIcon';
import './suhufRecitationRail.css';

export function RecitationAyahDetails({
  surah,
  ayah,
  text,
  onJump,
}: {
  surah: number;
  ayah: number;
  text?: string;
  onJump?: () => void;
}) {
  const { icon } = useSemanticColors();
  return (
    <>
      <ReadingPassageNumber surah={surah} ayah={ayah} color={icon.active} />
      {text && (
        <Box
          className="suhuf-recitation-ticker"
          aria-label="Recitation ayah text"
          tabIndex={0}
          dir="rtl"
          lang="ar"
        >
          <span key={`${surah}:${ayah}`}>{text}</span>
        </Box>
      )}
      {onJump && (
        <WorkspaceAction
          label="Jump to recitation ayah"
          icon={JumpToAyahIcon}
          onClick={onJump}
        />
      )}
    </>
  );
}

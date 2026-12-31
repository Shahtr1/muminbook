import type { QuranPassage } from '@muminbook/core';
import { useQuranRecitation } from '../../../../recitation/hooks/useQuranRecitation';
import { useSuhufWorkspaceContext } from '../../../../workspace/hooks/useSuhufWorkspaceContext';
import type { BookReaderProps } from '../workspacePaneTypes';

export function useQuranPaneSelection({
  panel,
  source,
  onDestinationSelect,
  reader: { activeTool, passageStore },
}: Pick<
  BookReaderProps,
  'panel' | 'source' | 'onDestinationSelect' | 'reader'
>) {
  const { surahs, selectConnectionPassage } = useSuhufWorkspaceContext();
  const recitation = useQuranRecitation(
    onDestinationSelect ? null : panel.activeTabId,
    source,
    panel.active,
    passageStore
  );

  function selectPassage(passage: QuranPassage) {
    const surahId = surahs.find(
      (surah) => surah.uuid === passage.divisions.surah
    )?._id;
    selectConnectionPassage(
      source,
      passage,
      panel.direction,
      recitation.select && surahId
        ? () => {
            void recitation.select?.(
              {
                uuid: passage.uuid,
                ayahNumber: passage.ayahNumber,
                surahId,
              },
              false
            );
          }
        : undefined,
      undefined,
      activeTool === 'text-select' ? undefined : activeTool
    );
  }

  return onDestinationSelect ?? selectPassage;
}

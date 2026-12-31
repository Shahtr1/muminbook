import type { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { useState, type ComponentProps } from 'react';
import { useSuhufWorkspaceContext } from '../../../../workspace/hooks/useSuhufWorkspaceContext';
import { SahihFootnotes, type FootnoteSelection } from '../../SahihFootnotes';
import type { BookReaderProps } from '../workspacePaneTypes';

type FootnoteControls = Pick<
  ComponentProps<typeof ReadingViewPanel>,
  'onFootnoteSelect' | 'renderTranslationFooter'
>;

export function useQuranPaneFootnotes({
  source,
  onDestinationSelect,
  reader: { passageStore, readingSettings, textScale },
}: Pick<
  BookReaderProps,
  'source' | 'onDestinationSelect' | 'reader'
>): FootnoteControls {
  const { updateReadingFile } = useSuhufWorkspaceContext();
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  if (source !== 'sahih' || onDestinationSelect) return {};

  const footnotesOpen = readingSettings?.footnotesOpen ?? true;
  const openFootnote = (uuid: number, id: number) => {
    setFootnoteSelection({
      uuid,
      id,
      readingUuid: passageStore.getPassage()?.uuid,
    });
    if (!footnotesOpen)
      updateReadingFile(source, () => ({ footnotesOpen: true }));
  };

  function toggleFootnotes() {
    setFootnoteSelection(undefined);
    updateReadingFile(source, (settings) => ({
      footnotesOpen: !(settings.footnotesOpen ?? true),
    }));
  }

  return {
    onFootnoteSelect: openFootnote,
    renderTranslationFooter: (ayat) => (
      <SahihFootnotes
        ayat={ayat}
        textScale={textScale}
        passageStore={passageStore}
        selection={footnoteSelection}
        expanded={footnotesOpen}
        onToggle={toggleFootnotes}
      />
    ),
  };
}

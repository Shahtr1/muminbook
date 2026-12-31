import { useOpenLibrarySource } from '@/app/window-apps/suhuf/hooks/useOpenLibrarySource';
import { QuranDivisionType, quranAyahUuid } from '@muminbook/core';
import { surahsOptions } from '@muminbook/web/reading/hooks/useSurahs';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { FamilyTreeMember } from './types';
import {
  FamilyTreeReferenceDialog,
  type ReferenceView,
} from './FamilyTreeReferenceDialog';
import { FamilyTreeLegend } from './FamilyTreeLegend';
import { FamilyTreePeople, type ReadingTarget } from './FamilyTreePeople';
import { FamilyTreeSurahs } from './FamilyTreeSurahs';
import { otherNameReferences, prophetReferences } from './referenceEntries';

export function FamilyTreeReferences({
  view,
  isOpen,
  prophet,
  members,
  onClose,
  finalFocusEl,
  onShowOnTree,
}: {
  view: ReferenceView;
  isOpen: boolean;
  prophet?: string;
  members: readonly FamilyTreeMember[];
  onClose: () => void;
  finalFocusEl: () => HTMLElement | null;
  onShowOnTree: (id: string) => void;
}) {
  const openSource = useOpenLibrarySource();
  const client = useQueryClient();
  const toast = useXToast();
  const lock = useRef(false);
  const [opening, setOpening] = useState<string>();
  const treeIds = new Map(members.map(({ uuid, _id }) => [uuid, _id]));

  async function read(
    key: string,
    surah: number,
    name: string,
    passage?: ReadingTarget
  ) {
    if (lock.current) return;
    lock.current = true;
    setOpening(key);
    try {
      let ayahUuid: number | undefined;
      if (passage) {
        const data = await client.fetchQuery(surahsOptions);
        ayahUuid = quranAyahUuid(data, surah, passage.ayah);
        if (ayahUuid === undefined)
          throw new Error('The surah data for this passage is incomplete.');
      }
      const opened = await openSource(
        'book',
        'indopak',
        name,
        undefined,
        { divisionType: QuranDivisionType.Surah, divisionNumber: surah },
        ayahUuid
      );
      if (opened) onClose();
    } catch (error) {
      toast.error(error);
    } finally {
      lock.current = false;
      setOpening(undefined);
    }
  }

  return (
    <FamilyTreeReferenceDialog
      view={view}
      isOpen={isOpen}
      onClose={onClose}
      finalFocusEl={finalFocusEl}
    >
      {view === 'surahs' && (
        <FamilyTreeSurahs
          opening={opening}
          onOpen={(surah) =>
            void read(
              String(surah.uuid),
              surah.uuid,
              surah.transliteration || surah.name
            )
          }
        />
      )}
      {view === 'legend' && <FamilyTreeLegend />}
      {(view === 'prophets' || view === 'names') && (
        <FamilyTreePeople
          kind={view}
          selected={prophet}
          entries={
            view === 'prophets' ? prophetReferences : otherNameReferences
          }
          opening={opening}
          treeIds={treeIds}
          onShowOnTree={onShowOnTree}
          onRead={(target, key) =>
            void read(key, target.surah, 'Quran', target)
          }
        />
      )}
    </FamilyTreeReferenceDialog>
  );
}

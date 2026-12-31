import { Button, Flex } from '@chakra-ui/react';
import {
  quranAyahUuid,
  QuranDivisionType,
  type QuranPassage,
} from '@muminbook/core';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import { useState } from 'react';
import { useSuhufWorkspaceContext } from '../../../../workspace/hooks/useSuhufWorkspaceContext';
import { AyahJumpPopover } from '../../AyahJumpPopover';
import type { BookReaderProps } from '../workspacePaneTypes';

export function useQuranPaneNavigation({
  panel,
  position,
  onDestinationSelect,
  reader: { jumpRevision, passageStore, pendingJump },
}: Pick<
  BookReaderProps,
  'panel' | 'position' | 'onDestinationSelect' | 'reader'
>) {
  const { suhuf, surahs, navigateToAyah, selectDivision } =
    useSuhufWorkspaceContext();
  const [navigationRevision, setNavigationRevision] = useState(0);
  const [destinationJump, setDestinationJump] = useState<{
    uuid: number;
    revision: number;
  }>();
  const tabId = panel.activeTabId;
  const filterType =
    panel.divisionFilter ??
    panel.division?.divisionType ??
    QuranDivisionType.Surah;
  const jumpToDivision = (division: QuranDivisionSelection) => {
    passageStore.setPassage(undefined);
    setNavigationRevision((revision) => revision + 1);
    selectDivision(panel.direction, division);
  };
  const jump = onDestinationSelect ? destinationJump : pendingJump;
  const jumpPosition = onDestinationSelect ? undefined : pendingJump?.position;
  const initialPosition = jump
    ? (jumpPosition ?? { id: `ayah-${jump.uuid}`, uuid: jump.uuid, offset: 0 })
    : navigationRevision === 0
      ? position
      : undefined;

  function jumpToAyah(surah: number, ayah: number) {
    if (!onDestinationSelect) {
      navigateToAyah(`${suhuf._id}:${tabId}`, surah, ayah);
      return;
    }
    const uuid = quranAyahUuid(surahs, surah, ayah);
    if (uuid)
      setDestinationJump((previous) => ({
        uuid,
        revision: (previous?.revision ?? 0) + 1,
      }));
  }

  function renderAyahPosition(passage: QuranPassage) {
    const reference = (
      <AyahJumpPopover
        surah={passage.divisions.surah}
        ayah={passage.ayahNumber}
        surahs={surahs}
        onJump={jumpToAyah}
      />
    );
    if (!onDestinationSelect) return reference;

    return (
      <Flex align="center" gap="1">
        <Button
          size="xs"
          variant="ghost"
          onClick={() => onDestinationSelect(passage)}
        >
          Use this passage
        </Button>
        <Flex w="8" flexShrink={0} justify="center">
          {reference}
        </Flex>
      </Flex>
    );
  }

  return {
    filterType,
    jumpToDivision,
    initialPosition,
    navigationRevision,
    jumpRevision: jump?.revision ?? jumpRevision,
    renderPosition:
      (tabId || onDestinationSelect) && surahs.length
        ? renderAyahPosition
        : undefined,
  };
}

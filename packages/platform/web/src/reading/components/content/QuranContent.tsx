import {
  QURAN_TAWBAH_FIRST_AYAH,
  QuranDivisionType,
  type QuranDivisionColors,
} from '@muminbook/core';
import spacings from '../../../ui/theme/spacings';
import type { AyahContent, Surah } from '../../types';
import { memo, useMemo } from 'react';
import { useBreakpointValue } from '@chakra-ui/react';
import { useSemanticColors } from '../../../ui/theme/hooks/useSemanticColors';
import { AyahMarker } from './AyahMarker';
import { SurahHeader } from './SurahHeader';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from '../reader/VirtualReadingFlow';
import type { ReadingFlowItem } from '../reader/readingFlowLayout';
import { QURAN_DIVISION_LABELS } from '../../divisions/quranDivisionLabels';
import { useColorModeValue } from '../../../ui/theme/ColorMode';

const bismalah = 'بِّسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export const QuranContent = memo(function QuranContent({
  data,
  surahs,
  filterType = QuranDivisionType.Surah,
  divisionColors,
  ...viewport
}: {
  data: AyahContent[];
  surahs: readonly (Pick<Surah, '_id' | 'name'> &
    Partial<Pick<Surah, 'uuid'>>)[];
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
} & ReadingFlowViewport) {
  const { overlay, icon } = useSemanticColors();
  const tintInk = useColorModeValue('black', 'white');
  const tintStrength = useColorModeValue('23%', '30%');
  const selectedColor =
    filterType === QuranDivisionType.Surah
      ? undefined
      : divisionColors?.[filterType];
  const lineHeight = parseInt(
    useBreakpointValue<string>({
      base: spacings.space['ayat-base-height'],
      md: spacings.space['ayat-md-height'],
    }) ?? spacings.space['ayat-base-height']
  );
  const markerSize = useBreakpointValue({ base: 28, md: 36 }) ?? 28;
  const items = useMemo(() => {
    const names = new Map(surahs.map((surah) => [surah._id, surah]));
    const items: ReadingFlowItem[] = [];

    for (const ayah of data) {
      const surah = names.get(ayah.surahId);
      const passage = ayah.passage;
      if (ayah.surahStart && surah) {
        items.push({
          id: `${ayah._id}-header`,
          kind: 'block',
          passage,
          content: (
            <SurahHeader
              name={surah.name}
              surah={passage?.divisions.surah ?? surah.uuid}
              juz={passage?.divisions.juz}
            />
          ),
        });
      }
      if (
        ayah.surahStart &&
        ayah.uuid !== 1 &&
        ayah.uuid !== QURAN_TAWBAH_FIRST_AYAH
      ) {
        items.push({
          id: `${ayah._id}-bismalah`,
          kind: 'text',
          text: bismalah,
          centered: true,
          passage,
        });
      }
      items.push({
        id: ayah._id,
        kind: 'text',
        text: ayah.content.text,
        passage,
        opening:
          selectedColor && passage?.starts.includes(filterType)
            ? {
                label: `Start of ${QURAN_DIVISION_LABELS[filterType]} ${passage.divisions[filterType]}`,
                background: `color-mix(in oklab, color-mix(in oklab, ${selectedColor} 80%, ${tintInk}) ${tintStrength}, transparent)`,
              }
            : undefined,
        centered: ayah.surahStart && ayah.uuid === 1,
        marker: {
          width: markerSize,
          content: <AyahMarker number={ayah.ayahNumber} size={markerSize} />,
        },
      });
    }
    return items;
  }, [
    data,
    surahs,
    markerSize,
    filterType,
    selectedColor,
    tintInk,
    tintStrength,
  ]);

  return (
    <VirtualReadingFlow
      items={items}
      mode="continuous"
      selectWholeItems
      {...viewport}
      dir="rtl"
      lang="ar"
      fontFamily="ArabicFont"
      textAlign="right"
      lineHeight={lineHeight}
      fontSize={{ base: '32px', md: '35px' }}
      css={{
        wordSpacing: '3px',
        backgroundImage: `repeating-linear-gradient(
          to bottom, transparent 0px, transparent ${lineHeight - 1}px,
          ${overlay.strong} ${lineHeight - 1}px, ${overlay.strong} ${lineHeight}px
        )`,
        '& [data-reading-ayah][data-highlighted] > [data-reading-text]': {
          backgroundColor: icon.hover,
        },
      }}
    />
  );
});

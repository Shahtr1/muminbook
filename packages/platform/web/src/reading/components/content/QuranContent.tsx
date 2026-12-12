import { QURAN_TAWBAH_FIRST_AYAH } from '@muminbook/core';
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

const bismalah = 'بِّسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export const QuranContent = memo(function QuranContent({
  data,
  surahs,
  ...viewport
}: {
  data: AyahContent[];
  surahs: readonly Pick<Surah, '_id' | 'name'>[];
} & ReadingFlowViewport) {
  const { overlay, icon } = useSemanticColors();
  const lineHeight = parseInt(
    useBreakpointValue<string>({
      base: spacings.space['ayat-base-height'],
      md: spacings.space['ayat-md-height'],
    }) ?? spacings.space['ayat-base-height']
  );
  const markerSize = useBreakpointValue({ base: 28, md: 36 }) ?? 28;
  const items = useMemo(() => {
    const names = new Map(surahs.map((surah) => [surah._id, surah.name]));
    const items: ReadingFlowItem[] = [];

    for (const ayah of data) {
      const name = names.get(ayah.surahId);
      if (ayah.surahStart && name) {
        items.push({
          id: `${ayah._id}-header`,
          kind: 'block',
          content: <SurahHeader name={name} />,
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
        });
      }
      items.push({
        id: ayah._id,
        kind: 'text',
        text: ayah.content.text,
        centered: ayah.surahStart && ayah.uuid === 1,
        marker: {
          width: markerSize,
          content: <AyahMarker number={ayah.ayahNumber} size={markerSize} />,
        },
      });
    }
    return items;
  }, [data, surahs, markerSize]);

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

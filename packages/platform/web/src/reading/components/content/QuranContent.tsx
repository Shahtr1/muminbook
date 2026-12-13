import {
  QURAN_TAWBAH_FIRST_AYAH,
  QuranDivisionType,
  READING_TEXT_SCALE,
  type QuranDivisionColors,
} from '@muminbook/core';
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
const indopakBismalah = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ';

export const QuranContent = memo(function QuranContent({
  data,
  surahs,
  filterType = QuranDivisionType.Surah,
  divisionColors,
  textScale = READING_TEXT_SCALE.default,
  ...viewport
}: {
  data: AyahContent[];
  surahs: readonly (Pick<Surah, '_id' | 'name'> &
    Partial<Pick<Surah, 'uuid'>>)[];
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
  textScale?: number;
} & ReadingFlowViewport) {
  const { overlay, icon } = useSemanticColors();
  const tintInk = useColorModeValue('black', 'white');
  const tintStrength = useColorModeValue('23%', '30%');
  const selectedColor =
    filterType === QuranDivisionType.Surah
      ? undefined
      : divisionColors?.[filterType];
  const typography = useBreakpointValue({
    base: { fontSize: 32, lineHeight: 55, markerSize: 28 },
    md: { fontSize: 35, lineHeight: 60, markerSize: 36 },
  }) ?? { fontSize: 32, lineHeight: 55, markerSize: 28 };
  const scale = textScale / 100;
  const fontSize = typography.fontSize * scale;
  const markerSize = Math.round(typography.markerSize * scale);
  const usesIndopak = data.some(
    ({ content }) => content.script === 'indopak-nastaleeq'
  );
  // The IndoPak font reserves 4175 vertical units for every 2048 units per em.
  const lineHeight = usesIndopak
    ? Math.ceil((fontSize * 4175) / 2048 + 8)
    : Math.ceil(typography.lineHeight * scale);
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
          text:
            ayah.content.script === 'indopak-nastaleeq'
              ? indopakBismalah
              : bismalah,
          centered: true,
          passage,
        });
      }
      items.push({
        id: ayah._id,
        kind: 'text',
        text: ayah.content.text,
        selectable: true,
        passage,
        opening:
          selectedColor && passage?.starts.includes(filterType)
            ? {
                label: `Start of ${QURAN_DIVISION_LABELS[filterType]} ${passage.divisions[filterType]}`,
                background: `color-mix(in oklab, color-mix(in oklab, ${selectedColor} 80%, ${tintInk}) ${tintStrength}, transparent)`,
              }
            : undefined,
        centered: ayah.surahStart && ayah.uuid === 1,
        ...(ayah.content.script !== 'indopak-nastaleeq' && {
          marker: {
            width: markerSize,
            content: <AyahMarker number={ayah.ayahNumber} size={markerSize} />,
          },
        }),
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
      fontFamily={usesIndopak ? 'IndoPakNastaleeq' : 'ArabicFont'}
      textAlign="right"
      lineHeight={lineHeight}
      blockHeight={56}
      rowDividerColor={overlay.strong}
      fontSize={`${fontSize}px`}
      css={{
        wordSpacing: '3px',
        '& [data-reading-ayah][data-highlighted] > [data-reading-text]': {
          backgroundColor: icon.hover,
        },
      }}
    />
  );
});

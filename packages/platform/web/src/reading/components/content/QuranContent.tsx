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
import { getDivisionOpening } from '../../divisions/quranDivisionLabels';
import type { ReactNode } from 'react';
import {
  useAyahSelectionStyles,
  type AyahSelectionBackgrounds,
} from '../reader/hooks/useAyahSelectionStyles';

export interface QuranReaderInteraction {
  wrapMarker?: (ayah: AyahContent, marker: ReactNode) => ReactNode;
  onAyahSelect?: (ayah: AyahContent) => void;
  active?: {
    surahId?: string;
    ayah: number;
    word?: number;
    wordCount?: number;
  };
  highlightColor?: string;
  backgrounds?: AyahSelectionBackgrounds;
}

const bismalah = 'بِّسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const indopakBismalah = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ';

export const QuranContent = memo(function QuranContent({
  data,
  surahs,
  filterType = QuranDivisionType.Surah,
  divisionColors,
  textScale = READING_TEXT_SCALE.default,
  interaction,
  ...viewport
}: {
  data: AyahContent[];
  surahs: readonly (Pick<Surah, '_id' | 'name'> &
    Partial<Pick<Surah, 'uuid'>>)[];
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
  textScale?: number;
  interaction?: QuranReaderInteraction;
} & ReadingFlowViewport) {
  const { overlay } = useSemanticColors();
  const selectionStyles = useAyahSelectionStyles(interaction?.backgrounds);
  const compact = useBreakpointValue({ base: true, md: false }) ?? true;
  const scale = textScale / 100;
  const ayahMarkerSize = (compact ? 30 : 40) * scale;
  const sourceAyahMarkerSize = (compact ? 28 : 34) * scale;
  const fontSize = (compact ? 30 : 32) * scale;
  const usesIndopak = data.some(
    ({ content }) => content.script === 'indopak-nastaleeq'
  );
  // The IndoPak font reserves 4175 vertical units for every 2048 units per em.
  const lineHeight = usesIndopak
    ? Math.max(60, Math.ceil((fontSize * 4175) / 2048 + 8))
    : Math.max(ayahMarkerSize + 10, Math.ceil((compact ? 55 : 60) * scale));
  const wrapMarker = interaction?.wrapMarker;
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
              scale={scale}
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
      const end = ayah.words?.at(-1);
      const sourceMarker =
        ayah.content.script === 'indopak-nastaleeq' &&
        end?.char_type_name === 'end' &&
        ayah.content.text.endsWith(` ${end.text}`)
          ? {
              text: end.text,
              fontSize: (compact ? 32 : 40) * scale,
              inlinePadding: (compact ? 2 : 3) * scale,
            }
          : undefined;
      const markerSize = sourceMarker ? sourceAyahMarkerSize : ayahMarkerSize;
      items.push({
        id: ayah._id,
        kind: 'text',
        text: sourceMarker
          ? ayah.content.text.slice(0, -sourceMarker.text.length - 1)
          : ayah.content.text,
        selectable: true,
        passage,
        opening: getDivisionOpening(passage, filterType, divisionColors),
        centered: ayah.surahStart && ayah.uuid === 1,
        marker:
          sourceMarker || ayah.content.script !== 'indopak-nastaleeq'
            ? {
                width: markerSize,
                source: sourceMarker,
                content: (wrapMarker ?? ((_ayah, marker) => marker))(
                  ayah,
                  <AyahMarker
                    number={ayah.ayahNumber}
                    size={markerSize}
                    compact={compact}
                    source={sourceMarker}
                  />
                ),
              }
            : undefined,
      });
    }
    return items;
  }, [
    data,
    surahs,
    filterType,
    divisionColors,
    compact,
    ayahMarkerSize,
    sourceAyahMarkerSize,
    scale,
    wrapMarker,
  ]);
  const active = interaction?.active;
  const activeAyah =
    active &&
    data.find(
      (ayah) =>
        ayah.surahId === active.surahId && ayah.ayahNumber === active.ayah
    );
  const words =
    activeAyah &&
    activeAyah.words?.filter(({ char_type_name }) => char_type_name === 'word');
  const matchedWords = Boolean(
    words?.length &&
    words.length === active?.wordCount &&
    words.every(({ text }) => !/\s/u.test(text))
  );

  return (
    <VirtualReadingFlow
      items={items}
      activeText={
        activeAyah && active && (!matchedWords || active.word !== undefined)
          ? {
              id: activeAyah._id,
              word: matchedWords ? active.word! - 1 : undefined,
            }
          : undefined
      }
      onSelectWholeItem={(id) => {
        const ayah = data.find((item) => item._id === id);
        if (ayah) interaction?.onAyahSelect?.(ayah);
      }}
      mode="continuous"
      selectWholeItems
      {...viewport}
      dir="rtl"
      lang="ar"
      fontFamily={usesIndopak ? 'IndoPakNastaleeq' : 'ArabicFont'}
      textAlign="right"
      lineHeight={lineHeight}
      blockHeight={Math.ceil(56 * scale)}
      rowDividerColor={overlay.strong}
      fontSize={`${fontSize}px`}
      css={{
        ...selectionStyles,
        wordSpacing: '3px',
        '& [data-reading-active-text]': {
          color: interaction?.highlightColor,
        },
      }}
    />
  );
});

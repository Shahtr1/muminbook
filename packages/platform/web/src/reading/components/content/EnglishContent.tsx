import {
  Box,
  chakra,
  Heading,
  Text,
  type SystemStyleObject,
} from '@chakra-ui/react';
import type { AyahContent, Surah } from '../../types';
import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from '../reader/VirtualReadingFlow';
import type { ReadingFlowItem } from '../reader/readingFlowLayout';
import {
  QuranDivisionType,
  READING_TEXT_SCALE,
  type QuranDivisionColors,
} from '@muminbook/core';
import { getDivisionOpening } from '../../divisions/quranDivisionLabels';
import {
  useAyahSelectionStyles,
  type AyahSelectionBackgrounds,
} from '../reader/hooks/useAyahSelectionStyles';

type TranslationAppearance = {
  viewport: SystemStyleObject;
  page: SystemStyleObject;
  chapter: SystemStyleObject;
  ayahNumber: SystemStyleObject;
  footnoteMarker: SystemStyleObject;
  footnoteMarkerSizing: { scale: number; padding: number; minWidth: number };
  endPadding: number;
  fontFamily: string;
};

export const EnglishContent = memo(function EnglishContent({
  data,
  surahs,
  appearance,
  onFootnoteSelect,
  selectionBackgrounds,
  filterType = QuranDivisionType.Surah,
  divisionColors,
  textScale = READING_TEXT_SCALE.default,
  ...viewport
}: {
  data: AyahContent[];
  surahs: readonly Pick<
    Surah,
    '_id' | 'name' | 'transliteration' | 'meaning'
  >[];
  appearance?: TranslationAppearance;
  onFootnoteSelect?: (uuid: number, id: number) => void;
  selectionBackgrounds?: AyahSelectionBackgrounds;
  textScale?: number;
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
} & ReadingFlowViewport) {
  const scale = textScale / 100;
  const selectionStyles = useAyahSelectionStyles(selectionBackgrounds);
  // Workspace configuration saves can change the callback without changing
  // the text. Keep the measured reading layout and invoke the current handler.
  const footnoteHandler = useRef(onFootnoteSelect);
  useLayoutEffect(() => {
    footnoteHandler.current = onFootnoteSelect;
  }, [onFootnoteSelect]);
  const supportsFootnotes = Boolean(onFootnoteSelect);
  const items = useMemo(() => {
    const surahsById = new Map(surahs.map((surah) => [surah._id, surah]));
    return data.flatMap<ReadingFlowItem>((ayah) => {
      const number = String(ayah.ayahNumber);
      const opening = getDivisionOpening(
        ayah.passage,
        filterType,
        divisionColors
      );
      const item: ReadingFlowItem = {
        id: ayah._id,
        kind: 'text',
        selectable: true,
        text: ayah.content.text,
        passage: ayah.passage,
        opening:
          opening && appearance
            ? { ...opening, color: 'var(--translation-division-color)' }
            : opening,
        ...(supportsFootnotes &&
          ayah.content.footnotes?.length && {
            inlineMarkers: ayah.content.footnotes.map(
              ({ id, marker, offset }) => ({
                offset,
                label: marker,
                sizing: appearance?.footnoteMarkerSizing,
                content: (
                  <chakra.button
                    type="button"
                    data-reading-ayah-marker=""
                    aria-label={`Read footnote ${marker} for ayah ${number}`}
                    css={appearance?.footnoteMarker}
                    onPointerUp={(event) => event.stopPropagation()}
                    onClick={() => footnoteHandler.current?.(ayah.uuid, id)}
                  >
                    {marker}
                  </chakra.button>
                ),
              })
            ),
          }),
        ...(appearance && {
          leadingLabel: (
            <Text
              as="span"
              css={appearance.ayahNumber}
              aria-label={`Ayah ${number}`}
            >
              {number}
            </Text>
          ),
        }),
      };
      const surah = ayah.surahStart && surahsById.get(ayah.surahId);
      if (!appearance || !surah) return [item];
      return [
        {
          kind: 'block',
          id: `surah-heading-${ayah.uuid}`,
          passage: ayah.passage,
          content: (
            <Box css={appearance.chapter}>
              <Box display="grid" justifyItems="center" gap="1.5">
                <Heading
                  as="h2"
                  fontFamily="inherit"
                  fontSize="1.45em"
                  lineHeight="1.1"
                  fontWeight="normal"
                >
                  {surah.transliteration || surah.name}
                </Heading>
                {surah.meaning && (
                  <Text as="span" fontSize="0.7em" lineHeight="1.2">
                    {surah.meaning}
                  </Text>
                )}
              </Box>
              <Box aria-hidden="true" data-reading-chapter-separator="" />
            </Box>
          ),
        },
        item,
      ];
    });
  }, [data, surahs, appearance, filterType, divisionColors, supportsFootnotes]);
  return (
    <VirtualReadingFlow
      items={items}
      mode="paragraphs"
      selectWholeItems
      {...viewport}
      dir="ltr"
      lang="en"
      lineHeight={Math.ceil((appearance ? 32 : 36) * scale)}
      fontSize={`${20 * scale}px`}
      fontFamily={appearance?.fontFamily}
      blockHeight={appearance ? Math.ceil(108 * scale) : undefined}
      paragraphGap={appearance ? Math.ceil(12 * scale) : undefined}
      leadingLabelWidth={appearance ? Math.ceil(52 * scale) : undefined}
      endPadding={appearance?.endPadding}
      css={[appearance?.page, selectionStyles]}
    />
  );
});

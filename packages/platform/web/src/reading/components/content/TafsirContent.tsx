import { Text, type SystemStyleObject } from '@chakra-ui/react';
import { memo, useMemo } from 'react';
import { tafsirBlocks } from '@muminbook/core';
import type { AyahContent } from '../../types';
import type { ReadingFlowItem } from '../reader/readingFlowLayout';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from '../reader/VirtualReadingFlow';

export { tafsirBlocks };
export type TafsirAppearance = {
  fontFamily: string;
  viewport: SystemStyleObject;
  page: SystemStyleObject;
  reference: SystemStyleObject;
};

export function tafsirParagraphs(html: string) {
  return tafsirBlocks(html).map(({ text }) => text);
}

export const TafsirContent = memo(function TafsirContent({
  data,
  textScale,
  appearance,
  ...viewport
}: {
  data: AyahContent[];
  textScale: number;
  appearance?: TafsirAppearance;
} & ReadingFlowViewport) {
  const items = useMemo(
    () =>
      data.flatMap<ReadingFlowItem>(({ uuid, content, passage }) => {
        const coverage = content.tafsir;
        if (!coverage) return [];
        const label =
          coverage.from === coverage.to
            ? coverage.from
            : `${coverage.from}–${coverage.to}`;
        const id =
          coverage.passageId === undefined
            ? `tafsir-gap-${uuid}`
            : `tafsir-${coverage.passageId}`;
        const paragraphs = tafsirBlocks(content.text);
        let passageTextOffset = 0;
        return [
          {
            id,
            kind: 'block',
            passage,
            content: (
              <Text as="h2" css={appearance?.reference}>
                {paragraphs.length
                  ? `Tafsir · ${label}`
                  : `No commentary available · ${label}`}
              </Text>
            ),
          },
          ...paragraphs.map(
            ({ text, presentation }, index): ReadingFlowItem => {
              const offset = passageTextOffset;
              passageTextOffset +=
                text.replace(/[ \t\r\n\f]+/gu, ' ').length + 1;
              return {
                id: `${id}-${index}`,
                kind: 'text',
                text,
                passageTextOffset: offset,
                passage,
                selectable: true,
                presentation,
                fontScale: presentation === 'arabic' ? 1.35 : undefined,
                centered: presentation !== undefined,
              };
            }
          ),
        ];
      }),
    [data, appearance]
  );
  const scale = textScale / 100;
  return (
    <VirtualReadingFlow
      {...viewport}
      items={items}
      mode="paragraphs"
      lang="en"
      dir="ltr"
      fontSize={`${20 * scale}px`}
      fontFamily={appearance?.fontFamily}
      lineHeight={Math.ceil(48 * scale)}
      blockHeight={Math.ceil(64 * scale)}
      paragraphGap={Math.ceil(14 * scale)}
      endPadding={40}
      css={appearance?.page ?? { paddingInline: '4' }}
    />
  );
});

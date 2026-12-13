import type { AyahContent } from '../../types';
import { memo, useMemo } from 'react';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from '../reader/VirtualReadingFlow';
import type { ReadingFlowItem } from '../reader/readingFlowLayout';
import { READING_TEXT_SCALE } from '@muminbook/core';

export const EnglishContent = memo(function EnglishContent({
  data,
  textScale = READING_TEXT_SCALE.default,
  ...viewport
}: { data: AyahContent[]; textScale?: number } & ReadingFlowViewport) {
  const scale = textScale / 100;
  const items = useMemo(
    () =>
      data.map<ReadingFlowItem>((ayah) => ({
        id: ayah._id,
        kind: 'text',
        text: ayah.content.text,
        passage: ayah.passage,
      })),
    [data]
  );
  return (
    <VirtualReadingFlow
      items={items}
      mode="paragraphs"
      {...viewport}
      dir="ltr"
      lang="en"
      lineHeight={Math.ceil(36 * scale)}
      fontSize={`${20 * scale}px`}
    />
  );
});

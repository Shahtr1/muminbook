import type { AyahContent } from '../../types';
import { memo, useMemo } from 'react';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from '../reader/VirtualReadingFlow';
import type { ReadingFlowItem } from '../reader/readingFlowLayout';

export const EnglishContent = memo(function EnglishContent({
  data,
  ...viewport
}: { data: AyahContent[] } & ReadingFlowViewport) {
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
      lineHeight={36}
      fontSize="20px"
    />
  );
});

import type { AyahContent } from '@/features/reading/types';
import { useMemo } from 'react';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from './VirtualReadingFlow';
import type { ReadingFlowItem } from './readingFlowLayout';

export const EnglishContent = ({
  data,
  ...viewport
}: { data: AyahContent[] } & ReadingFlowViewport) => {
  const items = useMemo(
    () =>
      data.flatMap<ReadingFlowItem>((ayah) =>
        ayah.content?.text
          ? [{ id: ayah._id, kind: 'text', text: ayah.content.text }]
          : []
      ),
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
};

import { Box } from '@chakra-ui/react';
import { TafsirContent } from '@muminbook/web/reading/components/content/TafsirContent';
import { useState } from 'react';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import type { AyahContent } from '@muminbook/web/reading/types';

const sections: AyahContent[] = [
  {
    _id: '8',
    uuid: 8,
    ayahNumber: 1,
    surahId: 'cow',
    surahStart: true,
    content: {
      text: '<h2>Sample commentary heading</h2><p>This showroom text demonstrates a commentary passage covering several ayat.</p><p>Select text or change its size to explore the reader.</p>',
      tafsir: { passageId: 1691, from: '2:1', to: '2:5', endUuid: 12 },
    },
  },
];

export function TafsirReadingPreview() {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  return (
    <Box
      ref={setViewport}
      css={tafsirReadingAppearance.viewport}
      h="24rem"
      overflow="auto"
    >
      {viewport && (
        <TafsirContent
          data={sections}
          viewport={viewport}
          textScale={100}
          appearance={tafsirReadingAppearance}
        />
      )}
    </Box>
  );
}

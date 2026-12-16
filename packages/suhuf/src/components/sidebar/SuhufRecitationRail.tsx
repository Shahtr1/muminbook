import { Box, Stack } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { getReading } from '@muminbook/web/reading/api/reading.service';
import { useSuhufRecitationPlayer } from '../../SuhufRecitationContext';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { recitableQuranSource } from '../../recitationSource';

export function SuhufRecitationRail() {
  const player = useSuhufRecitationPlayer();
  const { recitationAyah } = useSuhufWorkspaceContext();
  const selectedAyah = useQuery({
    queryKey: ['suhuf-recitation-ayah', recitationAyah],
    queryFn: () =>
      getReading(recitableQuranSource, {
        atUuid: recitationAyah,
        category: 'quran',
        context: 'true',
        limit: 1,
      }),
    enabled: recitationAyah !== undefined,
    staleTime: Infinity,
  });
  const ayah = selectedAyah.data?.data.find(
    ({ uuid }) => uuid === recitationAyah
  );

  return (
    <Stack align="center" gap="1" w="full" minW={0} data-suhuf-recitation="">
      {player?.widget}
      {ayah && (
        <Box
          w="full"
          minW={0}
          overflow="hidden"
          aria-label={`Selected ayah ${ayah.passage?.divisions.surah}:${ayah.ayahNumber}`}
          title={ayah.content.text}
          data-suhuf-recitation-ayah=""
        >
          <Box
            as="span"
            display="inline-block"
            dir="rtl"
            lang="ar"
            whiteSpace="nowrap"
            fontFamily="IndoPakNastaleeq"
            fontSize="20px"
            lineHeight="1.6"
            animation="suhuf-ayah-ticker 24s linear infinite"
            css={{
              '@keyframes suhuf-ayah-ticker': {
                from: { transform: 'translateX(100%)' },
                to: { transform: 'translateX(-100%)' },
              },
              '@media (prefers-reduced-motion: reduce)': {
                animation: 'none',
                textOverflow: 'ellipsis',
                overflow: 'hidden',
                maxW: 'full',
              },
            }}
          >
            {ayah.content.text}
          </Box>
        </Box>
      )}
    </Stack>
  );
}

import { Box, Button, Heading, Text } from '@chakra-ui/react';
import { QuranDivisionType } from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useOpenLibrarySource } from '@/app/window-apps/suhuf/hooks/useOpenLibrarySource';
import { DashboardTile } from './DashboardTile';

type DailyPassage = {
  surah: number;
  firstAyah: number;
  lastAyah: number;
  uuid: number;
  name: string;
  ayat: { uuid: number; text: string; translation: string }[];
};

export function DailyAyahTile({ date }: { date: Date }) {
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  const open = useOpenLibrarySource();
  const [opening, setOpening] = useState(false);
  const [view, setView] = useState<'ayah' | 'dua'>('ayah');
  const query = useQuery({
    queryKey: ['dashboard-quran', day],
    staleTime: 60 * 60_000,
    queryFn: ({ signal }) =>
      API.get<{ ayah: DailyPassage; dua: DailyPassage }>(
        '/books/quran-dashboard',
        { params: { day }, signal }
      ),
  });
  const passage = query.data?.[view];

  async function read() {
    if (!passage) return;
    setOpening(true);
    try {
      await open(
        'book',
        'indopak',
        'Quran',
        undefined,
        {
          divisionType: QuranDivisionType.Surah,
          divisionNumber: passage.surah,
        },
        passage.uuid
      );
    } finally {
      setOpening(false);
    }
  }

  return (
    <DashboardTile tone="jade">
      <Heading as="h2" className="dashboard-card-title">
        Quran &amp; Duas
      </Heading>
      <Box
        className="dashboard-ayah-navigation"
        aria-label="Daily Quran selection"
        role="group"
      >
        <Button
          className="dashboard-pill"
          variant="plain"
          aria-pressed={view === 'ayah'}
          onClick={() => setView('ayah')}
        >
          Daily Ayah
        </Button>
        <Button
          className="dashboard-pill"
          variant="plain"
          aria-pressed={view === 'dua'}
          onClick={() => setView('dua')}
        >
          Daily Dua
        </Button>
      </Box>
      <Box className="dashboard-ayah-body" flex="1" minH={0}>
        {query.isPending ? (
          <Loader role="status" aria-label="Loading daily Quran passage" />
        ) : !passage ? (
          <SomethingWentWrong
            transparent
            onRetry={() => void query.refetch()}
          />
        ) : (
          <>
            <Box
              className="dashboard-ayah-text"
              key={view}
              tabIndex={0}
              data-dashboard-scroll
              aria-label="Quran passage and translation"
            >
              <Box className="dashboard-ayah-arabic" lang="ar" dir="rtl">
                {passage.ayat.map(({ uuid, text }) => (
                  <Text key={uuid}>{text}</Text>
                ))}
              </Box>
              <Box className="dashboard-ayah-translation" lang="en">
                {passage.ayat.map(({ uuid, translation }) => (
                  <Text key={uuid}>{translation}</Text>
                ))}
              </Box>
            </Box>
            <Box as="footer" className="dashboard-ayah-footer">
              <Text>
                {passage.name} {passage.surah}:{passage.firstAyah}
                {passage.lastAyah !== passage.firstAyah &&
                  `–${passage.lastAyah}`}{' '}
                <span>· Saheeh International</span>
              </Text>
              <Button
                className="dashboard-pill"
                variant="plain"
                disabled={opening}
                onClick={() => void read()}
              >
                Read in Suhuf
              </Button>
            </Box>
          </>
        )}
      </Box>
    </DashboardTile>
  );
}

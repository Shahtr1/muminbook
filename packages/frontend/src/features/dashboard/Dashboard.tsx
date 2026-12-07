import {
  Badge,
  Box,
  CircularProgress,
  CircularProgressLabel,
  Divider,
  Flex,
  Grid,
  GridItem,
  Image,
  Spinner,
  Text,
  useBreakpointValue,
  useColorModeValue,
} from '@chakra-ui/react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import { Folder } from '@/features/explorer/components/Folder';
import { useIsMyFilesEmpty } from '@/features/explorer/hooks/useIsMyFilesEmpty';
import { useNavigate } from 'react-router-dom';
import { useOpenSuhuf } from '@/features/suhuf/hooks/useOpenSuhuf';
import { isAndroidApp } from '@/app/platform/platform';
import { PrayerShortcut } from '@/features/prayers/PrayerShortcut';
import { usePrayers } from '@/features/prayers/usePrayers';
import { prayerNames, prayerTimeLabel } from '@/features/prayers/prayers';

dayjs.extend(duration);

/* ===============================
   Hooks
================================ */

const useClock = () => {
  const [now, setNow] = useState(dayjs());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(dayjs());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return now;
};

const useLocation = () => {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        console.warn('Location denied');
      }
    );
  }, []);

  return coords;
};

const usePrayerData = (lat, lng) => {
  const [data, setData] = useState<{ timings: Record<string, string> } | null>(
    null
  );

  useEffect(() => {
    if (!lat || !lng) return;

    fetch(
      `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=2`
    )
      .then((res) => res.json())
      .then((res) => setData(res.data));
  }, [lat, lng]);

  return data;
};

const useHijri = (dateString) => {
  const [hijri, setHijri] = useState<{
    day: string;
    month: { en: string };
    year: string;
  } | null>(null);

  useEffect(() => {
    fetch(
      `https://api.aladhan.com/v1/gToH?date=${dayjs(dateString).format('DD-MM-YYYY')}`
    )
      .then((res) => res.json())
      .then((res) => setHijri(res.data.hijri));
  }, [dateString]);

  return hijri;
};

const useQibla = (lat, lng) => {
  const [direction, setDirection] = useState<number | null>(null);

  useEffect(() => {
    if (!lat || !lng) return;

    fetch(`https://api.aladhan.com/v1/qibla/${lat}/${lng}`)
      .then((res) => res.json())
      .then((res) => setDirection(res.data.direction));
  }, [lat, lng]);

  return direction;
};

const useDailyAyah = () => {
  const [ayah, setAyah] = useState<{
    text: string;
    surah: { englishName: string };
    numberInSurah: number;
  } | null>(null);

  useEffect(() => {
    fetch('https://api.alquran.cloud/v1/ayah/random/en.asad')
      .then((res) => res.json())
      .then((res) => setAyah(res.data));
  }, []);

  return ayah;
};

/* ===============================
   Helpers
================================ */

const getNextPrayer = (timings, now) => {
  const order = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  for (let name of order) {
    const time = timings[name];
    const prayerTime = dayjs(`${now.format('YYYY-MM-DD')} ${time}`);
    if (prayerTime.isAfter(now)) {
      return { name, time: prayerTime };
    }
  }
  return null;
};

const getRemaining = (target, now) => {
  const diff = target.diff(now);
  const d = dayjs.duration(diff);
  return `${d.hours()}h ${d.minutes()}m remaining`;
};

const ClockTile = ({ prayerData, hijri, text }) => {
  const now = useClock();

  const nextPrayer = prayerData ? getNextPrayer(prayerData.timings, now) : null;

  return (
    <>
      <Text fontSize="6xl" fontWeight="700" fontFamily="mono">
        {now.format('HH:mm')}
      </Text>

      <Text fontSize="sm" color={text.secondary} as="span">
        {now.format('ddd, MMM D')} •{' '}
        {hijri ? `${hijri.day} ${hijri.month.en}` : <Spinner size="xs" />}
      </Text>

      <Text fontSize="sm">
        {nextPrayer ? getRemaining(nextPrayer.time, now) : ''}
      </Text>
    </>
  );
};

const NextPrayerTile = ({ prayerData, text }) => {
  const now = useClock();

  const nextPrayer = prayerData ? getNextPrayer(prayerData.timings, now) : null;

  return (
    <>
      <Text fontSize="3xl" fontWeight="700" color={text.primary}>
        {nextPrayer ? nextPrayer.name : <Spinner size="sm" />}
      </Text>

      <Text fontSize="sm" color={text.secondary}>
        {nextPrayer ? getRemaining(nextPrayer.time, now) : ''}
      </Text>
    </>
  );
};

const AndroidNextPrayer = () => {
  const { state } = usePrayers();
  const next = state?.nextPrayer;
  return (
    <Flex direction="column" align="flex-start" gap={2}>
      {next && (
        <Text fontSize="xl" fontWeight="bold">
          {prayerNames[next.name]} ·{' '}
          {prayerTimeLabel(next.time, state?.settings.location?.zone)}
        </Text>
      )}
      <PrayerShortcut />
    </Flex>
  );
};

/* ===============================
   Tile
================================ */

const Tile = ({ children, colSpan = 1, rowSpan = 1 }) => {
  const { surface, border } = useSemanticColors();

  return (
    <GridItem colSpan={colSpan} rowSpan={rowSpan}>
      <Box
        bg={surface.content}
        border="1px solid"
        borderColor={border.subtle}
        borderRadius="2xl"
        p={6}
        h="100%"
        transition="all 0.25s ease"
        _hover={{
          transform: 'translateY(-4px)',
          bg: surface.elevated,
          borderColor: border.default,
        }}
        display="flex"
        flexDirection="column"
        justifyContent="space-between"
      >
        {children}
      </Box>
    </GridItem>
  );
};

/* ===============================
   Dashboard
   This is a mock dashboard for now, only the live data is correct, but needs more testing, user specific data is mocked
================================ */

export const Dashboard = () => {
  const { surface, text, border, brand } = useSemanticColors();
  const openSuhuf = useOpenSuhuf();
  const bgColor = useColorModeValue('bg.light', 'bg.dark');

  const { emptyMyFiles, isPending: isMyFilesEmptyPending } =
    useIsMyFilesEmpty();

  const dimensions = useBreakpointValue({
    base: '100px',
    sm: '150px',
  });

  const navigate = useNavigate();

  const coords = useLocation();
  const prayerData = usePrayerData(coords?.lat, coords?.lng);
  const hijri = useHijri(dayjs().format('YYYY-MM-DD'));
  const qibla = useQibla(coords?.lat, coords?.lng);
  const ayah = useDailyAyah();

  const prayersCompleted = 3;

  return (
    <Box
      h="100%"
      w="100%"
      bg={bgColor}
      overflow={{ base: 'auto', lg: 'hidden' }}
      p={{ base: 4, md: 6 }}
    >
      <Grid
        h={{ base: 'auto', lg: '100%' }}
        templateColumns={{
          base: '1fr',
          md: 'repeat(2, 1fr)',
          lg: 'repeat(4, 1fr)',
        }}
        templateRows={{
          base: 'auto',
          md: 'repeat(6, 1fr)',
          lg: 'repeat(4, 1fr)',
        }}
        gap={{ base: 4, md: 5 }}
      >
        {/* Clock */}
        <Tile colSpan={2} rowSpan={2}>
          <Box>
            <Text
              fontSize="10px"
              letterSpacing="2px"
              textTransform="uppercase"
              color={text.secondary}
            >
              Current Time
            </Text>

            <ClockTile prayerData={prayerData} hijri={hijri} text={text} />
          </Box>

          <Flex justify="space-between" fontSize="xs" color={text.secondary}>
            <Text>Sunrise {prayerData?.timings?.Sunrise || '--:--'}</Text>
            <Text>Sunset {prayerData?.timings?.Sunset || '--:--'}</Text>
          </Flex>
        </Tile>

        {/* Hijri */}
        <Tile>
          <Text
            fontSize="10px"
            letterSpacing="2px"
            textTransform="uppercase"
            color={text.secondary}
          >
            Hijri Date
          </Text>

          <Text fontSize="lg" fontWeight="600" color={text.primary} as="span">
            {hijri ? (
              `${hijri.day} ${hijri.month.en} ${hijri.year} AH`
            ) : (
              <Spinner size="sm" />
            )}
          </Text>

          <Divider my={2} borderColor={border.subtle} />
        </Tile>

        {/* Family Tree */}
        <Tile>
          <Flex
            direction="column"
            align="center"
            justify="space-between"
            h="100%"
            onClick={() => navigate('/features/family-tree')}
            cursor="pointer"
          >
            <Text
              fontSize="10px"
              letterSpacing="2px"
              textTransform="uppercase"
              color={text.secondary}
              mb={4}
            >
              family tree
            </Text>

            <Image
              src={`/images/logos/family-tree.svg`}
              alt="Logo"
              boxSize="30px"
              w={{ base: '100px', sm: '140px' }}
              h={{ base: '100px', sm: '140px' }}
            />
          </Flex>
        </Tile>

        <Tile rowSpan={1}>
          <Flex
            direction="column"
            align="center"
            justify="space-between"
            h="100%"
            cursor="pointer"
            onClick={openSuhuf}
          >
            <Text
              fontSize="10px"
              letterSpacing="2px"
              textTransform="uppercase"
              color={text.secondary}
              mb={4}
            >
              Suhuf
            </Text>

            {isMyFilesEmptyPending ? (
              <Spinner size="sm" />
            ) : (
              <Image
                src={`/images/logos/suhuf-logo.png`}
                alt="Logo"
                boxSize="30px"
                w={{ base: '100px', sm: '140px' }}
                h={{ base: '100px', sm: '140px' }}
              />
            )}
          </Flex>
        </Tile>
        <Tile rowSpan={1}>
          <Flex
            direction="column"
            align="center"
            justify="space-between"
            h="100%"
          >
            <Text
              fontSize="10px"
              letterSpacing="2px"
              textTransform="uppercase"
              color={text.secondary}
              mb={4}
            >
              My files
            </Text>

            {isMyFilesEmptyPending ? (
              <Spinner size="sm" />
            ) : (
              <Folder
                dimensions={dimensions}
                resource={{ name: 'My Files', empty: emptyMyFiles }}
                isMainEntry
                bgColor="unset"
                shadow="none"
                showLabel={false}
              />
            )}
          </Flex>
        </Tile>

        <Tile colSpan={2}>
          <Box>
            <Text
              fontSize="10px"
              letterSpacing="2px"
              textTransform="uppercase"
              color={text.secondary}
            >
              Next Prayer
            </Text>

            {isAndroidApp ? (
              <AndroidNextPrayer />
            ) : (
              <NextPrayerTile prayerData={prayerData} text={text} />
            )}
          </Box>

          {!isAndroidApp && (
            <>
              <Divider borderColor={border.subtle} />
              <Flex
                justify="space-between"
                fontSize="xs"
                color={text.secondary}
              >
                <Text>Isha {prayerData?.timings?.Isha || '--:--'}</Text>
                <Text>Maghrib {prayerData?.timings?.Maghrib || '--:--'}</Text>
              </Flex>
            </>
          )}
        </Tile>

        {/* Prayer Progress (Mock) */}
        <Tile rowSpan={1}>
          <Flex direction="column" align="center" justify="center" h="100%">
            <Text
              fontSize="10px"
              letterSpacing="2px"
              textTransform="uppercase"
              color={text.secondary}
              mb={4}
            >
              Prayers Today
            </Text>

            <CircularProgress
              value={(prayersCompleted / 5) * 100}
              size="120px"
              thickness="6px"
              trackColor={border.subtle}
              color={brand.primary}
            >
              <CircularProgressLabel fontWeight="bold">
                {prayersCompleted} / 5
              </CircularProgressLabel>
            </CircularProgress>
          </Flex>
        </Tile>

        {/* Qibla */}
        <Tile>
          <Text
            fontSize="10px"
            letterSpacing="2px"
            textTransform="uppercase"
            color={text.secondary}
          >
            Qibla
          </Text>

          <Flex align="center" justify="center" flex={1}>
            <Box
              w="80px"
              h="80px"
              borderRadius="full"
              border="2px solid"
              borderColor={border.default}
              display="flex"
              alignItems="center"
              justifyContent="center"
              fontWeight="bold"
              fontSize="lg"
              color={text.primary}
            >
              {qibla ? `${Math.round(qibla)}°` : <Spinner size="sm" />}
            </Box>
          </Flex>
        </Tile>

        {/* Daily Ayah */}
        <Tile colSpan={2} rowSpan={2}>
          <Box>
            <Text
              fontSize="10px"
              letterSpacing="2px"
              textTransform="uppercase"
              color={text.secondary}
            >
              Daily Ayah
            </Text>

            <Text
              fontSize="lg"
              fontWeight="500"
              mt={3}
              color={text.primary}
              as="span"
            >
              {ayah ? `“${ayah.text}”` : <Spinner size="sm" />}
            </Text>
          </Box>

          <Text fontSize="xs" color={text.secondary}>
            {ayah
              ? `Surah ${ayah.surah.englishName} ${ayah.numberInSurah}`
              : ''}
          </Text>
        </Tile>

        {/* Quran Progress (Mock) */}
        <Tile>
          <Text
            fontSize="10px"
            letterSpacing="2px"
            textTransform="uppercase"
            color={text.secondary}
          >
            Quran Progress
          </Text>

          <Flex direction="column" align="center" justify="center" flex={1}>
            <CircularProgress
              value={42}
              size="110px"
              thickness="8px"
              trackColor={border.subtle}
              color={brand.primary}
            >
              <CircularProgressLabel>
                <Flex direction="column" align="center">
                  <Text fontSize="xl" fontWeight="bold" color={text.primary}>
                    42 %
                  </Text>
                </Flex>
              </CircularProgressLabel>
            </CircularProgress>

            <Text mt={3} fontSize="xs" color={text.secondary}>
              12 / 30 Juz completed
            </Text>
          </Flex>
        </Tile>

        {/* Open Suhuf (Mock) */}
        <Tile colSpan={2}>
          <Text
            fontSize="10px"
            letterSpacing="2px"
            textTransform="uppercase"
            color={text.secondary}
          >
            Open Suhuf
          </Text>

          <Flex mt={3} gap={2} wrap="wrap">
            <Badge bg={brand.primary} color="white">
              Untitled • Edited 5m ago
            </Badge>

            <Badge bg={border.subtle} color={text.primary}>
              Reflection • 3 notes
            </Badge>

            <Badge bg={surface.elevated} color={text.primary}>
              Ramadan Notes • Active
            </Badge>
          </Flex>
        </Tile>
      </Grid>
    </Box>
  );
};

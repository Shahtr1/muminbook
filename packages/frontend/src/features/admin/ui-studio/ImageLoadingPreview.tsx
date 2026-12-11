import { getBookCover } from '@muminbook/explorer';
import { AndroidLoadingMark } from '@/app/icons/MuminbookMark';
import { suhufIdentity } from '@muminbook/suhuf';
import { Loader } from '@muminbook/web/ui/Loader';
import { ProgressiveImage } from '@muminbook/web/ui/ProgressiveImage';
import {
  DefaultLoadingIconContext,
  WindowAppearanceContext,
} from '@muminbook/web/ui/theme/WindowAppearanceContext';
import {
  AspectRatio,
  Box,
  Button,
  Flex,
  Image,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useEffect, useState } from 'react';

const cover = getBookCover('quran-cover.jpg');
const suhufAppearance = { loadingIcon: suhufIdentity.icon };

export function ImageLoadingPreview() {
  const [replay, setReplay] = useState(0);
  const [earlyReplay, setEarlyReplay] = useState(-1);
  const [lateReplay, setLateReplay] = useState(-1);
  const earlyCover = replay === earlyReplay ? cover : undefined;
  const lateCover = replay === lateReplay ? cover : undefined;

  useEffect(() => {
    if (!replay) return;
    const earlyTimer = window.setTimeout(() => setEarlyReplay(replay), 800);
    const lateTimer = window.setTimeout(() => setLateReplay(replay), 2_800);
    return () => {
      window.clearTimeout(earlyTimer);
      window.clearTimeout(lateTimer);
    };
  }, [replay]);

  return (
    <Stack gap={4}>
      <Flex gap={3} align="start">
        <Stack flex="1" minW={0} maxW="8rem">
          <Text fontSize="sm" fontWeight="semibold">
            Previous
          </Text>
          <AspectRatio ratio={2 / 3} bg="#eee">
            <Image
              src={lateCover}
              alt={lateCover ? 'Quran cover' : ''}
              fit="fill"
            />
          </AspectRatio>
        </Stack>
        <Stack flex="1" minW={0} maxW="8rem">
          <Text fontSize="sm" fontWeight="semibold">
            Updated
          </Text>
          <AspectRatio ratio={2 / 3} bg="brand.900">
            {earlyCover ? (
              <ProgressiveImage src={earlyCover} alt="Quran cover" fit="fill" />
            ) : (
              <Box />
            )}
          </AspectRatio>
        </Stack>
      </Flex>
      <Button
        alignSelf="start"
        size="sm"
        variant="outline"
        onClick={() => setReplay(replay + 1)}
      >
        Replay slow load
      </Button>
      <Flex gap={5} wrap="wrap">
        <Stack align="center" gap={1}>
          <Loader width="4rem" height="4rem" />
          <Text fontSize="sm">Muminbook</Text>
        </Stack>
        <Stack align="center" gap={1}>
          <DefaultLoadingIconContext.Provider value={AndroidLoadingMark}>
            <Loader width="4rem" height="4rem" />
          </DefaultLoadingIconContext.Provider>
          <Text fontSize="sm">Android</Text>
        </Stack>
        <Stack align="center" gap={1}>
          <WindowAppearanceContext.Provider value={suhufAppearance}>
            <Loader width="4rem" height="4rem" />
          </WindowAppearanceContext.Provider>
          <Text fontSize="sm">Suhuf</Text>
        </Stack>
      </Flex>
    </Stack>
  );
}

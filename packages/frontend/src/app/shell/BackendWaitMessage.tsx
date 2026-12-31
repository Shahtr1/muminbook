import { Box, Dialog, HStack, Spinner, Stack, Text } from '@chakra-ui/react';
import { useContext, useEffect, useState, useSyncExternalStore } from 'react';
import {
  isWaitingForBackend,
  subscribeToBackend,
} from '@/lib/api/backendConnection';
import { isAndroidApp } from '../platform/platform';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { PrayerShortcut } from '@/features/prayers/PrayerShortcut';
import { backendWaitingTips } from './backendWaitingTips';

const connectingMessage = 'Still connecting to Muminbook…';

export function BackendWaitMessage({
  connectingInDialog = false,
}: {
  connectingInDialog?: boolean;
}) {
  const waiting = useSyncExternalStore(subscribeToBackend, isWaitingForBackend);
  const dialog = useContext(WindowAppearanceContext)?.dialog;
  const { surface, text } = useSemanticColors();

  if (!waiting) return null;

  if (connectingInDialog) {
    return (
      <XModal
        isOpen
        contentStyles={{
          maxW: 'sm',
          color: text.primary,
          ...(!dialog && { bg: surface.elevated, borderRadius: 'xl' }),
        }}
      >
        <ConnectionWaitContent inDialog />
      </XModal>
    );
  }

  return (
    <Stack
      align="start"
      alignSelf="center"
      bg={surface.elevated}
      color={text.primary}
      borderRadius="md"
      gap={1}
      maxW="100%"
      px={3}
      py={2}
      fontSize="sm"
    >
      <ConnectionWaitContent />
    </Stack>
  );
}

function ConnectionWaitContent({ inDialog = false }: { inDialog?: boolean }) {
  const { surface, border, icon } = useSemanticColors();
  const tips = isAndroidApp
    ? backendWaitingTips.android
    : backendWaitingTips.web;
  const [tipIndex, setTipIndex] = useState(0);
  const Title = inDialog ? Dialog.Title : Text;

  useEffect(() => {
    if (tips.length < 2) return;
    const interval = setInterval(() => {
      setTipIndex((index) => (index + 1) % tips.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [tips.length]);

  return (
    <Stack gap={2.5} w="full" minW={0}>
      <HStack align="center" gap={2}>
        <Spinner
          aria-hidden="true"
          color={icon.active}
          size="xs"
          flexShrink={0}
          _motionReduce={{ animation: 'none' }}
        />
        <Title
          role={inDialog ? undefined : 'status'}
          fontSize="sm"
          fontWeight="semibold"
          whiteSpace="nowrap"
        >
          {connectingMessage}
        </Title>
      </HStack>

      <Box
        role="group"
        aria-label="Muminbook feature tip"
        bg={surface.subtle}
        borderRadius="md"
        overflow="hidden"
        px={3}
        py={2}
      >
        <Text
          key={tipIndex}
          fontSize="xs"
          truncate
          _motionSafe={{
            animationName: 'fade-in, slide-from-bottom',
            animationDuration: '180ms',
            animationTimingFunction: 'ease-out',
            '--slide-from-bottom-distance': '0.25rem',
          }}
        >
          {tips[tipIndex]}
        </Text>
      </Box>

      <Box
        as="details"
        borderTopWidth="1px"
        borderColor={border.subtle}
        fontSize="xs"
      >
        <Box
          as="summary"
          display="block"
          cursor="pointer"
          py={2}
          fontWeight="medium"
          textDecoration="underline"
          textUnderlineOffset="3px"
          css={{ '&::-webkit-details-marker': { display: 'none' } }}
        >
          Why the wait?
        </Box>
        <Text whiteSpace="nowrap">
          Free hosting can take a minute to start.
        </Text>
      </Box>
      {inDialog && <PrayerShortcut />}
    </Stack>
  );
}

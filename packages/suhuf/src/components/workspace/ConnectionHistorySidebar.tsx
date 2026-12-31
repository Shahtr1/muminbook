import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Box, Button, Flex, Stack, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { Surah } from '@muminbook/web/reading/types';
import { useEffect, useState } from 'react';
import { LuArrowLeft, LuArrowRight, LuHistory, LuX } from 'react-icons/lu';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { connectionHistoryAge } from '../../connections/connectionHistory';
import type { ConnectionHistory, ConnectionHistoryEntry } from '../../types';
import {
  suhufAyahBackgrounds,
  suhufColors,
  suhufConnectionTargetColor,
} from '../../suhufColors';
import {
  ConnectionBookIcon,
  ConnectionFileIcon,
} from '../icons/ConnectionIcons';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';

const suhufSurface = {
  content: { base: suhufColors.content.light, _dark: suhufColors.content.dark },
  frame: { base: suhufColors.frame.light, _dark: suhufColors.frame.dark },
  gutter: { base: suhufColors.gutter.light, _dark: suhufColors.gutter.dark },
  icon: { base: suhufColors.icon.light, _dark: suhufColors.icon.dark },
};

function locationLabel(entry: ConnectionHistoryEntry, surahs: Surah[]) {
  if (entry.source.kind === 'file') {
    const matchIndex = entry.matches?.findIndex(
      (position) =>
        position.id === entry.position.id &&
        position.word === entry.position.word &&
        position.offset === entry.position.offset
    );
    if (
      entry.matches &&
      matchIndex !== undefined &&
      matchIndex >= 0 &&
      entry.matches.length > 1
    )
      return `Match ${matchIndex + 1} of ${entry.matches.length}`;
    return entry.position.id.startsWith('block-')
      ? 'Linked passage'
      : 'Reading position';
  }
  const uuid = entry.position.uuid;
  if (!uuid) return 'Reading position';
  let preceding = 0;
  for (const surah of [...surahs].sort(
    (first, second) => first.uuid - second.uuid
  )) {
    if (uuid <= preceding + surah.totalAyat)
      return `${surah.transliteration ?? `Surah ${surah.uuid}`} ${surah.uuid}:${uuid - preceding}`;
    preceding += surah.totalAyat;
  }
  return `Ayah ${uuid}`;
}

export function ConnectionHistoryPanel({
  history,
  surahs,
  onNavigate,
  onClose,
}: {
  history?: ConnectionHistory;
  surahs: Surah[];
  onNavigate: (index: number) => void;
  onClose: () => void;
}) {
  const { text } = useSemanticColors();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const entries = history?.entries ?? [];
  const cursor = history?.cursor ?? -1;
  return (
    <Flex
      as="aside"
      aria-label="Connections history"
      direction="column"
      w="min(320px, calc(100vw - 32px))"
      h="full"
      minH={0}
      bg={suhufSurface.content}
      borderInlineStartWidth="1px"
      borderColor={suhufSurface.gutter}
      boxShadow="-8px 0 24px rgba(0, 0, 0, 0.16)"
    >
      <Flex
        align="center"
        gap="2"
        px="4"
        minH="52px"
        bg={suhufSurface.frame}
        borderBottomWidth="1px"
        borderColor={suhufSurface.gutter}
      >
        <Box color={suhufSurface.icon}>
          <LuHistory size={18} aria-hidden="true" />
        </Box>
        <Text fontSize="sm" fontWeight="semibold" flex="1">
          History
        </Text>
        <Button
          size="xs"
          variant="ghost"
          aria-label="Close history"
          color={suhufSurface.icon}
          _hover={{ bg: suhufAyahBackgrounds.hover, color: text.primary }}
          onClick={onClose}
        >
          <LuX aria-hidden="true" />
        </Button>
      </Flex>
      <Flex
        align="center"
        gap="1"
        px="3"
        py="2"
        bg={suhufSurface.frame}
        borderBottomWidth="1px"
        borderColor={suhufSurface.gutter}
      >
        <Button
          size="xs"
          variant="ghost"
          aria-label="Back in Connections"
          disabled={cursor <= 0}
          color={suhufSurface.icon}
          _hover={{ bg: suhufAyahBackgrounds.hover, color: text.primary }}
          onClick={() => onNavigate(cursor - 1)}
        >
          <LuArrowLeft aria-hidden="true" />
        </Button>
        <Button
          size="xs"
          variant="ghost"
          aria-label="Forward in Connections"
          disabled={cursor < 0 || cursor >= entries.length - 1}
          color={suhufSurface.icon}
          _hover={{ bg: suhufAyahBackgrounds.hover, color: text.primary }}
          onClick={() => onNavigate(cursor + 1)}
        >
          <LuArrowRight aria-hidden="true" />
        </Button>
        <Text ms="auto" fontSize="xs" color={text.secondary}>
          {entries.length
            ? `${entries.length} ${entries.length === 1 ? 'place' : 'places'}`
            : 'No history'}
        </Text>
      </Flex>
      <Stack
        className={suhufScrollbarClassName}
        css={suhufScrollbarStyles}
        overflowY="auto"
        flex="1"
        minH={0}
        gap="1"
        p="2"
      >
        {!entries.length && (
          <Flex
            flex="1"
            direction="column"
            align="center"
            justify="center"
            gap="2"
            px="4"
            textAlign="center"
          >
            <Box color={suhufSurface.icon}>
              <LuHistory size={24} aria-hidden="true" />
            </Box>
            <Text fontSize="sm" fontWeight="medium">
              Your reading trail starts here
            </Text>
            <Text fontSize="xs" color={text.secondary}>
              Open a connection to revisit it later.
            </Text>
          </Flex>
        )}
        {entries
          .map((entry, index) => ({ entry, index }))
          .reverse()
          .map(({ entry, index }) => {
            const active = index === cursor;
            const SourceIcon =
              entry.source.kind === 'book'
                ? ConnectionBookIcon
                : ConnectionFileIcon;
            return (
              <Button
                key={`${index}:${entry.source.kind}:${entry.source.source}`}
                variant="ghost"
                h="auto"
                minH="56px"
                w="full"
                px="2"
                py="2"
                justifyContent="start"
                textAlign="start"
                aria-current={active ? 'step' : undefined}
                bg={active ? suhufAyahBackgrounds.selected : undefined}
                _hover={{ bg: suhufAyahBackgrounds.hover }}
                borderInlineStartWidth="2px"
                borderInlineStartColor={
                  active ? suhufConnectionTargetColor : 'transparent'
                }
                borderRadius="sm"
                onClick={() => onNavigate(index)}
              >
                <Flex w="full" minW={0} align="center" gap="2">
                  <Box
                    color={
                      active ? suhufConnectionTargetColor : suhufSurface.icon
                    }
                    flexShrink={0}
                  >
                    <SourceIcon size={16} aria-hidden="true" />
                  </Box>
                  <Stack gap="0" minW={0} flex="1">
                    <Text
                      fontSize="sm"
                      fontWeight={active ? 'semibold' : 'medium'}
                      truncate
                    >
                      {entry.source.name}
                    </Text>
                    <Text fontSize="xs" color={text.secondary} truncate>
                      {locationLabel(entry, surahs)}
                    </Text>
                  </Stack>
                  <Tooltip
                    content={
                      entry.visitedAt
                        ? new Date(entry.visitedAt).toLocaleString()
                        : undefined
                    }
                  >
                    <Text
                      fontSize="xs"
                      color={text.secondary}
                      fontVariantNumeric="tabular-nums"
                    >
                      {connectionHistoryAge(entry.visitedAt, now)}
                    </Text>
                  </Tooltip>
                </Flex>
              </Button>
            );
          })}
      </Stack>
    </Flex>
  );
}

export function ConnectionHistorySidebar({ onClose }: { onClose: () => void }) {
  const { connectionHistory, surahs, navigateConnectionHistory } =
    useSuhufWorkspaceContext();
  return (
    <ConnectionHistoryPanel
      history={connectionHistory}
      surahs={surahs}
      onNavigate={(index) => void navigateConnectionHistory(index)}
      onClose={onClose}
    />
  );
}

export function ConnectionHistoryPreview() {
  const [cursor, setCursor] = useState(1);
  const entries: ConnectionHistoryEntry[] = [
    {
      source: {
        kind: 'book',
        source: 'sample-book',
        name: 'Saheeh International',
      },
      position: { id: 'ayah-41', uuid: 41, offset: 0 },
      visitedAt: '2026-12-21T09:15:00.000Z',
    },
    {
      source: { kind: 'file', source: 'sample-file', name: 'Study notes' },
      position: { id: 'block-sample', offset: 0 },
      visitedAt: '2026-12-21T09:22:00.000Z',
    },
  ];
  return (
    <Box h="360px" w="320px" maxW="full">
      <ConnectionHistoryPanel
        history={{ entries, cursor }}
        surahs={[]}
        onNavigate={setCursor}
        onClose={() => setCursor(-1)}
      />
    </Box>
  );
}

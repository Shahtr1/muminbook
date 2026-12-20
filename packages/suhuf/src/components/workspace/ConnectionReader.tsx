import { Box, Button, Flex, Text } from '@chakra-ui/react';
import {
  getDocument,
  fileAvailabilityQueryMeta,
} from '@muminbook/web/files/resources';
import { useQuery } from '@tanstack/react-query';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import type { ConnectionSource, SuhufPosition } from '../../types';
import { connectionId } from '../../connections';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { DocumentReadOnlyContent } from './DocumentReadOnlyContent';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';

export function ConnectionsPrompt({ children }: { children: ReactNode }) {
  return (
    <Flex
      flex="1"
      minH="0"
      w="full"
      h="full"
      align="center"
      justify="center"
      p="4"
    >
      <Text fontSize="sm" textAlign="center" role="status">
        {children}
      </Text>
    </Flex>
  );
}

function DocumentReader({
  source,
  position,
  onPositionChange,
}: {
  source: string;
  position?: SuhufPosition;
  onPositionChange: (position: SuhufPosition) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const restored = useRef(false);
  const document = useQuery({
    queryKey: ['suhuf-document', source],
    queryFn: ({ signal }) => getDocument(source, signal),
    meta: fileAvailabilityQueryMeta,
    retry: false,
    gcTime: 0,
  });
  useLayoutEffect(() => {
    if (document.data && viewport.current && !restored.current) {
      viewport.current.scrollTop = position?.offset ?? 0;
      restored.current = true;
    }
  }, [document.data, position?.offset]);
  if (document.isPending) return <Loader />;
  if (document.isError) {
    const status =
      document.error && 'status' in document.error
        ? document.error.status
        : undefined;
    if (status === 403 || status === 404)
      return <ConnectionsPrompt>This source is unavailable</ConnectionsPrompt>;
    return <SomethingWentWrong onRetry={() => void document.refetch()} />;
  }
  return (
    <Box
      ref={viewport}
      flex="1"
      minH="0"
      overflowY="auto"
      p="3"
      className={suhufScrollbarClassName}
      onScroll={(event) =>
        onPositionChange({
          id: 'document',
          offset: event.currentTarget.scrollTop,
        })
      }
    >
      <DocumentReadOnlyContent content={document.data.content} />
    </Box>
  );
}

export function ConnectionReader({
  tab,
  books,
}: {
  tab: ConnectionSource;
  books: BookCatalogEntry[];
}) {
  const { surahs, quranStructure, connectionSelection } =
    useSuhufWorkspaceContext();
  const { position, savePosition } = useWorkspacePosition([
    'connections',
    tab.kind,
    tab.source,
  ]);
  const [jump, setJump] = useState<SuhufPosition>();
  const [passageStore] = useState(createReadingPassageStore);
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  const [footnotesOpen, setFootnotesOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const origin = books.find(
    (book) => book.uuid === connectionSelection?.source
  );
  const destination = books.find((book) => book.uuid === tab.source);
  const unavailable =
    tab.kind === 'book' &&
    (!isQuranReadingSource(tab.source) ||
      !destination ||
      destination.readingStatus === 'unavailable' ||
      destination.readingStatus === 'unsupported');
  // These registered editions share the provider's canonical Quran ayah addresses.
  const related =
    tab.kind === 'book' &&
    isQuranReadingSource(connectionSelection?.source) &&
    origin?.sourceMetadata?.provider === 'quran-foundation' &&
    destination?.sourceMetadata?.provider === 'quran-foundation' &&
    connectionSelection?.passage;
  function followSelection() {
    if (!related) return;
    const next = {
      id: `ayah-${related.uuid}`,
      uuid: related.uuid,
      word: 0,
      offset: 0,
    };
    setJump(next);
    savePosition(next);
    setRevision((value) => value + 1);
  }
  if (unavailable)
    return <ConnectionsPrompt>This source is unavailable</ConnectionsPrompt>;
  const initial = jump ?? position;
  return (
    <Flex flex="1" minH="0" minW="0" direction="column">
      {related && (
        <Flex p="1" justify="end">
          <Button size="xs" variant="ghost" onClick={followSelection}>
            View selected passage {related.divisions.surah}:{related.ayahNumber}
          </Button>
        </Flex>
      )}
      {tab.kind === 'file' ? (
        <DocumentReader
          source={tab.source}
          position={position}
          onPositionChange={savePosition}
        />
      ) : initial ? (
        <ReadingViewPanel
          key={`${connectionId(tab)}:${revision}`}
          source={tab.source}
          readOnly
          showToolbars={false}
          initialPosition={initial}
          onPositionChange={savePosition}
          passageStore={passageStore}
          surahs={surahs}
          quranStructure={quranStructure}
          translationAppearance={sahihReadingAppearance}
          tafsirAppearance={tafsirReadingAppearance}
          scrollbarClassName={suhufScrollbarClassName}
          onFootnoteSelect={
            tab.source === 'sahih'
              ? (uuid, id) => {
                  setFootnoteSelection({
                    uuid,
                    id,
                    readingUuid: passageStore.getPassage()?.uuid,
                  });
                  setFootnotesOpen(true);
                }
              : undefined
          }
          renderTranslationAside={
            tab.source === 'sahih'
              ? (ayat) =>
                  ayat.some((ayah) => ayah.content.footnotes?.length) ? (
                    <SahihFootnotes
                      position="right"
                      ayat={ayat}
                      passageStore={passageStore}
                      selection={footnoteSelection}
                      expanded={footnotesOpen}
                      onToggle={() => setFootnotesOpen((open) => !open)}
                    />
                  ) : null
              : undefined
          }
        />
      ) : (
        <ConnectionsPrompt>
          {connectionSelection
            ? related
              ? 'Choose View selected passage to open this source.'
              : 'No connection to this selection.'
            : 'Select a passage to see its connections.'}
        </ConnectionsPrompt>
      )}
    </Flex>
  );
}

import { Box, Flex, Text } from '@chakra-ui/react';
import { READING_TEXT_SCALE } from '@muminbook/core';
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
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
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
    return (
      <SomethingWentWrong transparent onRetry={() => void document.refetch()} />
    );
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
  const { surface } = useSemanticColors();
  const { surahs, quranStructure, connectionJump, clearConnectionJump } =
    useSuhufWorkspaceContext();
  const { position, savePosition } = useWorkspacePosition([
    'connections',
    tab.kind,
    tab.source,
  ]);
  const [jump, setJump] = useState<{
    position?: SuhufPosition;
    revision: number;
  }>({ position, revision: 0 });
  const tabId = connectionId(tab);
  useLayoutEffect(() => {
    if (connectionJump?.id !== tabId) return;
    setJump({
      position: connectionJump.position,
      revision: connectionJump.revision,
    });
    clearConnectionJump();
  }, [connectionJump, clearConnectionJump, tabId]);
  const [passageStore] = useState(createReadingPassageStore);
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  const [footnotesOpen, setFootnotesOpen] = useState(false);
  const [textScale, setTextScale] = useState<number>(
    READING_TEXT_SCALE.default
  );
  const destination = books.find((book) => book.uuid === tab.source);
  const unavailable =
    tab.kind === 'book' &&
    (!isQuranReadingSource(tab.source) ||
      !destination ||
      destination.readingStatus === 'unavailable' ||
      destination.readingStatus === 'unsupported');
  if (unavailable)
    return <ConnectionsPrompt>This source is unavailable</ConnectionsPrompt>;
  const initial = jump.position ?? position;
  return (
    <Flex flex="1" minH="0" minW="0" direction="column">
      {tab.kind === 'file' ? (
        <DocumentReader
          source={tab.source}
          position={position}
          onPositionChange={savePosition}
        />
      ) : initial ? (
        <ReadingViewPanel
          key={`${connectionId(tab)}:${jump.revision}`}
          source={tab.source}
          readOnly
          transparentErrors
          toolbarOrientation="horizontal"
          textScale={textScale}
          onTextScaleChange={(change) =>
            setTextScale((current) =>
              Math.min(
                READING_TEXT_SCALE.max,
                Math.max(READING_TEXT_SCALE.min, current + change)
              )
            )
          }
          initialPosition={initial}
          onPositionChange={savePosition}
          passageStore={passageStore}
          surahs={surahs}
          quranStructure={quranStructure}
          translationAppearance={{
            ...sahihReadingAppearance,
            viewport: {
              ...sahihReadingAppearance.viewport,
              bg: surface.content,
            },
          }}
          tafsirAppearance={{
            ...tafsirReadingAppearance,
            viewport: {
              ...tafsirReadingAppearance.viewport,
              bg: surface.content,
            },
          }}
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
          Select a passage to see its connections.
        </ConnectionsPrompt>
      )}
    </Flex>
  );
}

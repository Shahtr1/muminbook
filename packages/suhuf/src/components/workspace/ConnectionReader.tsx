import { Box, Flex, Text } from '@chakra-ui/react';
import { useReadingTextScale } from '../../hooks/useReadingTextScale';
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
import { isHadithCollection, type DocumentNode } from '@muminbook/core';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import {
  connectionPositionIdentity,
  positionKey,
} from '../../workspace/workspacePositionKey';
import type { ConnectionSource, SuhufPosition } from '../../types';
import { connectionId } from '../../connections/connections';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { DocumentReadOnlyContent } from './DocumentReadOnlyContent';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';
import { useFollowBookCitation } from '../../hooks/useFollowBookCitation';
import { ConnectionReadingTools } from './ConnectionReadingToolsToggle';
import { suhufBookTargetStyles } from '../../suhufColors';
import { useBookHighlights } from './hooks/useBookHighlights';
import { BookAnnotationMarkers } from './BookAnnotationMarkers';
import { suhufAnnotationControlStyles } from '../../suhufIdentity';
import { HadithReader } from './HadithReader';
import { readingFileKey } from '../../workspace/workspaceTabs';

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
  targetBlockId,
  targetOffset,
  onPositionChange,
  textScale,
  onTextScaleChange,
  renderMobileTools,
}: {
  source: string;
  textScale: number;
  onTextScaleChange?: (change: number) => void;
  renderMobileTools: (controls: ReactNode) => ReactNode;
  position?: SuhufPosition;
  targetBlockId?: string;
  targetOffset?: number;
  onPositionChange: (position: SuhufPosition) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const restored = useRef(false);
  const [renderedContent, setRenderedContent] = useState<DocumentNode>();
  const followCitation = useFollowBookCitation();
  const document = useQuery({
    queryKey: ['suhuf-document', source],
    queryFn: ({ signal }) => getDocument(source, signal),
    meta: fileAvailabilityQueryMeta,
    retry: false,
    gcTime: 0,
  });
  useLayoutEffect(() => {
    const container = viewport.current;
    if (
      !container ||
      !renderedContent ||
      renderedContent !== document.data?.content ||
      restored.current
    )
      return;
    const block = position?.id.startsWith('block-')
      ? position.id.slice(6)
      : undefined;
    function restoreScroll(container: HTMLDivElement) {
      if (!container.clientHeight) return false;
      const target =
        block && container.querySelector(`[data-id="${CSS.escape(block)}"]`);
      container.scrollTop = target
        ? container.scrollTop +
          target.getBoundingClientRect().top -
          container.getBoundingClientRect().top
        : (position?.offset ?? 0);
      restored.current = true;
      return true;
    }
    if (restoreScroll(container)) return;

    const observer = new ResizeObserver(() => {
      if (restoreScroll(container)) observer.disconnect();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [document.data?.content, position, renderedContent]);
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
      position="relative"
      flex="1"
      minH={0}
      minW={0}
      display="flex"
      flexDirection="row"
    >
      <DocumentReadOnlyContent
        content={document.data.content}
        onContentRendered={setRenderedContent}
        onCitationOpen={(address, rect) => void followCitation(address, rect)}
        reader={{
          viewport,
          textScale,
          targetBlockId,
          targetOffset,
          jumpToTarget: position?.id.startsWith('block-'),
          onScroll: (event) => {
            if (!restored.current) return;
            onPositionChange({
              id: 'document',
              offset: event.currentTarget.scrollTop,
            });
          },
        }}
      />
      <ConnectionReadingTools
        textScale={textScale}
        onTextScaleChange={onTextScaleChange}
        renderMobileTools={renderMobileTools}
      />
    </Box>
  );
}

export function ConnectionReader({
  tab,
  books,
  renderMobileTools,
}: {
  tab: ConnectionSource;
  books: BookCatalogEntry[];
  renderMobileTools: (controls: ReactNode) => ReactNode;
}) {
  const {
    suhuf,
    surahs,
    quranStructure,
    connectionJump,
    clearConnectionJump,
    readingFiles,
    updateReadingFile,
  } = useSuhufWorkspaceContext();
  const identity = connectionPositionIdentity(tab);
  const { position, savePosition } = useWorkspacePosition(identity);
  const target = suhuf.config?.connectionTargets?.[positionKey(identity)];
  const [lastJump, setLastJump] = useState<{
    position?: SuhufPosition;
    revision: number;
  }>({ position, revision: 0 });
  const tabId = connectionId(tab);
  const pendingJump = connectionJump?.id === tabId ? connectionJump : undefined;
  const jump = pendingJump ?? lastJump;
  useLayoutEffect(() => {
    if (!pendingJump) return;
    setLastJump(pendingJump);
    clearConnectionJump();
  }, [pendingJump, clearConnectionJump]);
  const [passageStore] = useState(createReadingPassageStore);
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  const [footnotesOpen, setFootnotesOpen] = useState(false);
  const [bookRoot, setBookRoot] = useState<HTMLDivElement | null>(null);
  const bookMarkers = useBookHighlights(
    suhuf._id,
    tab.kind === 'book' ? tab.source : undefined,
    bookRoot,
    { canDelete: false }
  );
  const destination = books.find((book) => book.uuid === tab.source);
  const { textScale, onTextScaleChange } = useReadingTextScale(
    tab.source,
    'connections'
  );
  const unavailable =
    tab.kind === 'book' &&
    ((!isQuranReadingSource(tab.source) && !isHadithCollection(tab.source)) ||
      !destination ||
      destination.readingStatus === 'unavailable' ||
      destination.readingStatus === 'unsupported');
  if (unavailable)
    return <ConnectionsPrompt>This source is unavailable</ConnectionsPrompt>;
  const initial = jump.position ?? position;
  if (bookMarkers.failed)
    return <SomethingWentWrong transparent onRetry={bookMarkers.retry} />;
  if (bookMarkers.pending)
    return <Loader role="status" aria-label="Loading reading annotations" />;
  if (tab.kind === 'book' && isHadithCollection(tab.source)) {
    return (
      <Flex
        ref={setBookRoot}
        flex="1"
        minH={0}
        minW={0}
        position="relative"
        css={suhufAnnotationControlStyles}
      >
        <HadithReader
          key={`${tabId}:${jump.revision}`}
          source={tab.source}
          position={initial}
          preferPositionLanguage={jump.revision > 0}
          settings={
            readingFiles[readingFileKey(tab.source, 'connections')]?.hadith
          }
          onSettingsChange={(edit) =>
            updateReadingFile(
              tab.source,
              (saved) => ({ hadith: edit(saved.hadith ?? {}) }),
              'connections'
            )
          }
          onPositionChange={savePosition}
          readOnly
          textScale={{ en: textScale, ar: textScale }}
          onTextScaleChange={onTextScaleChange}
          renderConnectionTools={() => (
            <ConnectionReadingTools
              textScale={textScale}
              onTextScaleChange={onTextScaleChange}
              renderMobileTools={renderMobileTools}
            />
          )}
        />
        <BookAnnotationMarkers {...bookMarkers} />
      </Flex>
    );
  }
  return (
    <Flex
      flex="1"
      minH="0"
      minW="0"
      direction="column"
      css={suhufBookTargetStyles}
    >
      {tab.kind === 'file' ? (
        <DocumentReader
          key={jump.revision}
          source={tab.source}
          position={initial}
          textScale={textScale}
          onTextScaleChange={onTextScaleChange}
          renderMobileTools={renderMobileTools}
          targetBlockId={target?.kind === 'file' ? target.blockId : undefined}
          targetOffset={target?.kind === 'file' ? target.offset : undefined}
          onPositionChange={savePosition}
        />
      ) : initial ? (
        <>
          <Flex
            position="relative"
            data-connection-reading-content=""
            flex="1"
            minH={0}
            minW={0}
            direction="column"
          >
            <Flex
              ref={setBookRoot}
              flex="1"
              minH={0}
              minW={0}
              css={suhufAnnotationControlStyles}
            >
              <ReadingViewPanel
                key={`${connectionId(tab)}:${jump.revision}`}
                source={tab.source}
                readOnly
                transparentErrors
                toolbarOrientation="vertical"
                renderReadingTools={() => (
                  <ConnectionReadingTools
                    passageStore={passageStore}
                    textScale={textScale}
                    onTextScaleChange={onTextScaleChange}
                    renderMobileTools={renderMobileTools}
                  />
                )}
                textScale={textScale}
                onTextScaleChange={onTextScaleChange}
                initialPosition={initial}
                selectedPassageUuid={
                  target?.kind === 'book' ? target.uuid : undefined
                }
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
                            textScale={textScale}
                            passageStore={passageStore}
                            selection={footnoteSelection}
                            expanded={footnotesOpen}
                            onToggle={() => setFootnotesOpen((open) => !open)}
                          />
                        ) : null
                    : undefined
                }
              />
            </Flex>
            <BookAnnotationMarkers {...bookMarkers} />
          </Flex>
        </>
      ) : (
        <ConnectionsPrompt>
          Select a passage to see its connections.
        </ConnectionsPrompt>
      )}
    </Flex>
  );
}

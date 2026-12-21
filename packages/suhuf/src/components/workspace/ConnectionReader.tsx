import { Box, Flex, Icon, Text } from '@chakra-ui/react';
import { useReadingTextScale } from '../../hooks/useQuranReadingPreferences';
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
import type { DocumentNode } from '@muminbook/core';
import {
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import {
  connectionPositionIdentity,
  positionKey,
} from '../../workspacePositionKey';
import type { ConnectionSource, SuhufPosition } from '../../types';
import { connectionId } from '../../connections';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { DocumentReadOnlyContent } from './DocumentReadOnlyContent';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';
import { useFollowBookCitation } from '../../hooks/useFollowBookCitation';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { RelatedSourcesIcon } from '../icons/ConnectionIcons';
import { ConnectionReadingToolsToggle } from './ConnectionReadingToolsToggle';
import { suhufBookTargetStyles } from '../../suhufColors';
import { eligibleConnectionBooks } from '../../connections';
import { DocumentBacklinks } from './DocumentBacklinks';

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
}: {
  source: string;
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
      flexDirection="column"
    >
      <Box position="absolute" top="1" right="2" zIndex={2}>
        <DocumentBacklinks
          fileId={source}
          content={document.data.content}
          iconOnly
        />
      </Box>
      <DocumentReadOnlyContent
        content={document.data.content}
        onContentRendered={setRenderedContent}
        onCitationOpen={(address, rect) => void followCitation(address, rect)}
        reader={{
          viewport,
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
  const { surface } = useSemanticColors();
  const {
    suhuf,
    surahs,
    quranStructure,
    connectionJump,
    clearConnectionJump,
    selectConnectionPassage,
    panels,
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
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const destination = books.find((book) => book.uuid === tab.source);
  const relatedTarget = target?.kind === 'book' ? target.uuid : undefined;
  const hasRelatedSources =
    tab.kind === 'book' &&
    relatedTarget !== undefined &&
    destination?.sourceMetadata?.provider === 'quran-foundation' &&
    eligibleConnectionBooks(books).some(
      (book) =>
        book.uuid !== tab.source &&
        book.sourceMetadata?.provider === destination.sourceMetadata?.provider
    );
  const relatedActions =
    hasRelatedSources && relatedTarget !== undefined
      ? [
          {
            label: 'View sources',
            content: (
              <Icon boxSize={3} asChild>
                <RelatedSourcesIcon />
              </Icon>
            ),
            onClick: (event: MouseEvent<HTMLButtonElement>) => {
              const rect = event.currentTarget.getBoundingClientRect();
              setMobileToolsOpen(false);
              selectConnectionPassage(
                tab.source,
                { uuid: relatedTarget },
                panels.find((panel) => panel.active)?.direction ?? 'left',
                undefined,
                rect,
                true
              );
            },
          },
        ]
      : undefined;
  const { textScale, onTextScaleChange } = useReadingTextScale(tab.source, {
    area: 'connections',
  });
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
          targetBlockId={target?.kind === 'file' ? target.blockId : undefined}
          targetOffset={target?.kind === 'file' ? target.offset : undefined}
          onPositionChange={savePosition}
        />
      ) : initial ? (
        <>
          <Flex
            data-connection-reading-content=""
            flex="1"
            minH={0}
            minW={0}
            direction="column"
          >
            <ReadingViewPanel
              key={`${connectionId(tab)}:${jump.revision}`}
              source={tab.source}
              readOnly
              transparentErrors
              toolbarOrientation="vertical"
              renderReadingTools={() => (
                <Box
                  display={{ base: 'none', md: 'block' }}
                  alignSelf="flex-end"
                  flexShrink={0}
                >
                  <ReadingToolSidebar
                    readOnly
                    compactButtons
                    passageStore={passageStore}
                    textScale={textScale}
                    onTextScaleChange={onTextScaleChange}
                    leadingActions={relatedActions}
                  />
                </Box>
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
            {renderMobileTools(
              <Box display={{ base: 'block', md: 'none' }}>
                <ConnectionReadingToolsToggle
                  passageStore={passageStore}
                  textScale={textScale}
                  onTextScaleChange={onTextScaleChange}
                  leadingActions={relatedActions}
                  alignWithWorkspaceHeader
                  open={mobileToolsOpen}
                  onOpenChange={setMobileToolsOpen}
                />
              </Box>
            )}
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

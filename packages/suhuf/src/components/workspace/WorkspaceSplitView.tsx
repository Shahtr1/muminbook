import { Button, Flex } from '@chakra-ui/react';
import {
  QuranDivisionType,
  isHadithCollection,
  type HadithLanguage,
  quranAyahUuid,
  type QuranDivisionColors,
  type QuranPassage,
} from '@muminbook/core';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { Loader } from '@muminbook/web/ui/Loader';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import type { SuhufPanel } from '../../types';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import { WelcomePanel } from '../panels/WelcomePanel';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { ReadingSidebarPanel } from '../sidebar/ReadingSidebarPanel';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import {
  suhufActiveAccent,
  suhufAnnotationControlStyles,
} from '../../suhufIdentity';
import { suhufAyahBackgrounds } from '../../suhufColors';
import { FilePreview } from './FilePreview';
import { PaneTabs } from './PaneTabs';
import {
  getActivePaneTab,
  readingFileKey,
} from '../../workspace/workspaceTabs';
import {
  legacyPanePositions,
  panelPositionIdentity,
} from '../../workspace/workspacePositionKey';
import {
  workspaceFrame,
  workspacePaneBasis,
  workspacePaneMinHeight,
  workspaceResizeRange,
} from './workspaceAppearance';
import { useWorkspacePaneSize } from '../../hooks/useWorkspacePaneSize';
import { useQuranRecitation } from '../../recitation/hooks/useQuranRecitation';
import { useReadingTextScale } from '../../hooks/useReadingTextScale';
import { AyahJumpPopover } from './AyahJumpPopover';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { LinkDestinationControls } from './LinkDestinationControls';
import { linkDestinationSurfaces } from './linkDestinationAppearance';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { eligibleConnectionBooks } from '../../connections/connections';
import {
  annotationQueryKey,
  citationQueryKey,
  createBookBookmark,
  deleteBookAnnotation,
  getPassageCitation,
  getSourceBookmarks,
} from '../../services/suhuf.service';
import { DocumentLinkDestination } from './DocumentLinkDestination';
import { useBookHighlights } from './hooks/useBookHighlights';
import { BookAnnotationMarkers } from './BookAnnotationMarkers';
import { HadithReader } from './HadithReader';
import highlightCursor from '../icons/highlight-cursor.svg?url';
import commentCursor from '../icons/comment-cursor.svg?url';
import { BookmarksIcon } from '../icons/BookmarksIcon';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

function ignoreHadithPosition() {}

function PanelContent({
  panel,
  width,
  divisionColors,
  onDestinationSelect,
}: {
  panel: SuhufPanel;
  width: number;
  divisionColors?: QuranDivisionColors;
  onDestinationSelect?: (
    passage: Pick<QuranPassage, 'uuid'>,
    language?: HadithLanguage
  ) => void;
}) {
  const { surface } = useSemanticColors();
  const {
    suhuf,
    showReadingToolbars,
    surahs,
    quranStructure,
    selectDivision,
    readingFiles,
    updateReadingFile,
    readerJump,
    clearReaderJump,
    navigateToAyah,
    selectConnectionPassage,
    connectionSelection,
    connectionPopoverOpen,
    setConnectionPopoverOpen,
  } = useSuhufWorkspaceContext();
  const readingSettings = panel.source
    ? readingFiles[readingFileKey(panel.source)]
    : undefined;
  const { textScale, onTextScaleChange } = useReadingTextScale(panel.source);
  const [passageStore] = useState(createReadingPassageStore);
  const currentPassage = useSyncExternalStore(
    passageStore.subscribe,
    passageStore.getPassage
  );
  const bookmarkQuery = useQuery({
    queryKey: [...annotationQueryKey, 'bookmarks', panel.source],
    queryFn: ({ signal }) => getSourceBookmarks(panel.source!, signal),
    enabled: Boolean(
      panel.source && !onDestinationSelect && panel.fileType === 'reading'
    ),
  });
  const queryClient = useQueryClient();
  const toast = useXToast();
  const bookmarkLock = useRef(false);
  const [bookmarkPending, setBookmarkPending] = useState(false);
  const {
    data: bookmarkData,
    refetch: refetchBookmark,
    isPending,
  } = bookmarkQuery;
  const currentBookmark = bookmarkQuery.data?.items.find(
    (item) => item.type === 'bookmark' && item.uuid === currentPassage?.uuid
  );
  const toggleBookmark = useCallback(
    async (uuid = currentPassage?.uuid, language?: HadithLanguage) => {
      if (!panel.source || !uuid || isPending || bookmarkLock.current) return;
      bookmarkLock.current = true;
      setBookmarkPending(true);
      try {
        const data =
          bookmarkData ?? (await refetchBookmark({ throwOnError: true })).data;
        const bookmark = data?.items.find(
          (item) => item.type === 'bookmark' && item.uuid === uuid
        );
        if (bookmark) await deleteBookAnnotation(bookmark._id);
        else if (language)
          await createBookBookmark(panel.source, uuid, language);
        else await createBookBookmark(panel.source, uuid);
        toast.success(bookmark ? 'Bookmark removed' : 'Bookmark added');
        await queryClient.invalidateQueries({ queryKey: annotationQueryKey });
      } catch {
        toast.error(new Error('Could not update this bookmark. Try again.'));
      } finally {
        bookmarkLock.current = false;
        setBookmarkPending(false);
      }
    },
    [
      bookmarkData,
      currentPassage,
      isPending,
      panel.source,
      queryClient,
      refetchBookmark,
      toast,
    ]
  );
  useEffect(() => {
    if (!panel.active || panel.fileType !== 'reading' || onDestinationSelect)
      return;
    const bookmarkShortcut = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== 'b' ||
        event.defaultPrevented ||
        event.shiftKey ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.repeat
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"]'
        )
      )
        return;
      event.preventDefault();
      void toggleBookmark();
    };
    document.addEventListener('keydown', bookmarkShortcut);
    return () => document.removeEventListener('keydown', bookmarkShortcut);
  }, [onDestinationSelect, panel.active, panel.fileType, toggleBookmark]);
  const [activeTool, setActiveTool] = useState<
    'text-select' | 'comment' | 'highlight'
  >('text-select');
  const chooseTool = useCallback(
    (tool: typeof activeTool) => {
      window.getSelection()?.removeAllRanges();
      setConnectionPopoverOpen(false);
      setActiveTool(tool);
    },
    [setConnectionPopoverOpen]
  );
  useEffect(() => setActiveTool('text-select'), [panel.source]);
  useEffect(() => {
    if (!panel.active || panel.fileType !== 'reading' || onDestinationSelect)
      return;
    const choose = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat)
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"]'
        )
      )
        return;
      const key = event.key.toLowerCase();
      const tool =
        !event.shiftKey && key === 'v'
          ? 'text-select'
          : !event.shiftKey && key === 's'
            ? 'comment'
            : event.shiftKey && key === 'h'
              ? 'highlight'
              : undefined;
      if (tool) {
        event.preventDefault();
        chooseTool(tool);
      }
    };
    document.addEventListener('keydown', choose);
    return () => document.removeEventListener('keydown', choose);
  }, [chooseTool, onDestinationSelect, panel.active, panel.fileType]);
  const bookRoot = useRef<HTMLDivElement>(null);
  const bookMarkers = useBookHighlights(
    panel.fileType === 'reading' && !onDestinationSelect
      ? panel.source
      : undefined,
    bookRoot,
    {
      draft:
        connectionPopoverOpen &&
        connectionSelection?.intent === 'comment' &&
        connectionSelection.source === panel.source &&
        connectionSelection.direction === panel.direction
          ? connectionSelection
          : undefined,
    }
  );
  const recitation = useQuranRecitation(
    panel.fileType === 'reading' && !onDestinationSelect
      ? panel.activeTabId
      : null,
    panel.source,
    panel.active,
    passageStore
  );
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  const [navigationRevision, setNavigationRevision] = useState(0);
  const [jumpRevision, setJumpRevision] = useState(0);
  const [destinationJump, setDestinationJump] = useState<{
    uuid: number;
    revision: number;
  }>();
  const pendingJump =
    readerJump?.direction === panel.direction &&
    readerJump.tabId === panel.activeTabId &&
    readerJump.revision > jumpRevision
      ? readerJump
      : undefined;
  useLayoutEffect(() => {
    if (!pendingJump) return;
    setJumpRevision(pendingJump.revision);
    clearReaderJump(pendingJump.revision);
  }, [clearReaderJump, pendingJump]);
  const identity = panelPositionIdentity(panel);
  const { position, savePosition } = useWorkspacePosition(
    identity,
    panel.scrollPosition,
    legacyPanePositions(panel.direction, identity)
  );

  if (panel.fileType === 'reading' && isHadithCollection(panel.source)) {
    const source = panel.source;
    return (
      <Flex
        ref={bookRoot}
        position="relative"
        flex="1"
        minH={0}
        minW={0}
        css={suhufAnnotationControlStyles}
      >
        <HadithReader
          key={`${source}:${pendingJump?.revision ?? jumpRevision}`}
          source={source}
          position={pendingJump?.position ?? position}
          preferPositionLanguage={Boolean(pendingJump)}
          annotationTarget={pendingJump?.annotation}
          settings={onDestinationSelect ? undefined : readingSettings?.hadith}
          initialListOpen={
            !onDestinationSelect &&
            readingSettings?.sidebar === 'list' &&
            readingSettings.sidebarOpen
          }
          onSettingsChange={
            onDestinationSelect
              ? undefined
              : (edit) =>
                  updateReadingFile(source, (saved) => ({
                    hadith: edit(saved.hadith ?? {}),
                  }))
          }
          onPositionChange={
            onDestinationSelect ? ignoreHadithPosition : savePosition
          }
          onPassageSelect={(uuid, language, rect) => {
            if (onDestinationSelect) onDestinationSelect({ uuid }, language);
            else
              selectConnectionPassage(
                source,
                { uuid },
                panel.direction,
                undefined,
                rect,
                activeTool === 'text-select' ? undefined : activeTool,
                language
              );
          }}
          onBookmark={
            onDestinationSelect
              ? undefined
              : (uuid, language) => void toggleBookmark(uuid, language)
          }
          bookmarked={(uuid) =>
            bookmarkData?.items.some((item) => item.uuid === uuid) ?? false
          }
          bookmarkPending={bookmarkPending || isPending}
          drawerWidth={
            width ? Math.max(100, Math.min(264, width - 78)) : undefined
          }
          textScale={{ en: textScale, ar: textScale }}
          activeTool={
            onDestinationSelect || !showReadingToolbars ? undefined : activeTool
          }
          onToolSelect={chooseTool}
          onTextScaleChange={
            onDestinationSelect || !showReadingToolbars
              ? undefined
              : onTextScaleChange
          }
        />
        <BookAnnotationMarkers {...bookMarkers} />
      </Flex>
    );
  }

  if (panel.fileType === 'reading' && panel.source) {
    const source = panel.source;
    const tabId = panel.activeTabId;
    const footnotesOpen = readingSettings?.footnotesOpen ?? true;
    const openFootnote = (uuid: number, id: number) => {
      setFootnoteSelection({
        uuid,
        id,
        readingUuid: passageStore.getPassage()?.uuid,
      });
      if (!footnotesOpen)
        updateReadingFile(source, () => ({ footnotesOpen: true }));
    };
    const filterType =
      panel.divisionFilter ??
      panel.division?.divisionType ??
      QuranDivisionType.Surah;
    const jumpToDivision = (division: QuranDivisionSelection) => {
      passageStore.setPassage(undefined);
      setNavigationRevision((revision) => revision + 1);
      selectDivision(panel.direction, division);
    };
    const jump = onDestinationSelect ? destinationJump : pendingJump;
    const jumpPosition = onDestinationSelect
      ? undefined
      : pendingJump?.position;
    const destinationSurfaces = onDestinationSelect
      ? linkDestinationSurfaces(surface)
      : undefined;
    return (
      <Flex flex="1" minH={0} minW={0} position="relative">
        <Flex
          ref={bookRoot}
          flex="1"
          minH={0}
          minW={0}
          css={[
            suhufAnnotationControlStyles,
            activeTool === 'text-select' || onDestinationSelect
              ? undefined
              : {
                  '& [data-reading-text], & [data-reading-text] *': {
                    cursor: `url("${activeTool === 'highlight' ? highlightCursor : commentCursor}") 3 21, crosshair`,
                  },
                },
          ]}
        >
          <ReadingViewPanel
            activeTool={activeTool}
            onToolSelect={chooseTool}
            source={source}
            onPassageSelect={
              onDestinationSelect ??
              ((passage) => {
                const surahId = surahs.find(
                  (surah) => surah.uuid === passage.divisions.surah
                )?._id;
                selectConnectionPassage(
                  source,
                  passage,
                  panel.direction,
                  recitation.select && surahId
                    ? () => {
                        void recitation.select?.(
                          {
                            uuid: passage.uuid,
                            ayahNumber: passage.ayahNumber,
                            surahId,
                          },
                          false
                        );
                      }
                    : undefined,
                  undefined,
                  activeTool === 'text-select' ? undefined : activeTool
                );
              })
            }
            textScale={textScale}
            onTextScaleChange={
              onDestinationSelect ? undefined : onTextScaleChange
            }
            bookmarkAction={
              !onDestinationSelect && panel.source
                ? {
                    saved: Boolean(currentBookmark),
                    disabled: !currentPassage || isPending || bookmarkPending,
                    content: <BookmarksIcon stacked={false} />,
                    onClick: () => void toggleBookmark(),
                  }
                : undefined
            }
            showToolbars={onDestinationSelect ? true : showReadingToolbars}
            toolbarOrientation={onDestinationSelect ? 'horizontal' : 'vertical'}
            toolbarBackground={destinationSurfaces?.section}
            division={panel.division}
            surahs={surahs}
            quranStructure={quranStructure}
            sidebar={
              !onDestinationSelect && (
                <ReadingSidebarPanel
                  panel={panel}
                  paneWidth={width}
                  passageStore={passageStore}
                  filterType={filterType}
                  divisionColors={divisionColors}
                  onSelectDivision={jumpToDivision}
                />
              )
            }
            scrollbarClassName={suhufScrollbarClassName}
            initialPosition={
              jump
                ? (jumpPosition ?? {
                    id: `ayah-${jump.uuid}`,
                    uuid: jump.uuid,
                    offset: 0,
                  })
                : navigationRevision === 0
                  ? position
                  : undefined
            }
            onPositionChange={onDestinationSelect ? undefined : savePosition}
            navigationRevision={navigationRevision}
            jumpRevision={jump?.revision ?? jumpRevision}
            passageStore={passageStore}
            translationAppearance={sahihReadingAppearance}
            tafsirAppearance={tafsirReadingAppearance}
            onFootnoteSelect={
              source === 'sahih' && !onDestinationSelect
                ? openFootnote
                : undefined
            }
            renderTranslationFooter={
              source === 'sahih' && !onDestinationSelect
                ? (ayat) => (
                    <SahihFootnotes
                      ayat={ayat}
                      passageStore={passageStore}
                      selection={footnoteSelection}
                      expanded={footnotesOpen}
                      onToggle={() => {
                        setFootnoteSelection(undefined);
                        updateReadingFile(source, (settings) => ({
                          footnotesOpen: !(settings.footnotesOpen ?? true),
                        }));
                      }}
                    />
                  )
                : undefined
            }
            renderPosition={
              (tabId || onDestinationSelect) && surahs.length
                ? (passage) => {
                    const reference = (
                      <AyahJumpPopover
                        surah={passage.divisions.surah}
                        ayah={passage.ayahNumber}
                        surahs={surahs}
                        onJump={(surah, ayah) => {
                          if (!onDestinationSelect) {
                            navigateToAyah(
                              `${suhuf._id}:${tabId}`,
                              surah,
                              ayah
                            );
                            return;
                          }
                          const uuid = quranAyahUuid(surahs, surah, ayah);
                          if (uuid)
                            setDestinationJump((previous) => ({
                              uuid,
                              revision: (previous?.revision ?? 0) + 1,
                            }));
                        }}
                      />
                    );
                    return onDestinationSelect ? (
                      <Flex align="center" gap="1">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => onDestinationSelect(passage)}
                        >
                          Use this passage
                        </Button>
                        <Flex w="8" flexShrink={0} justify="center">
                          {reference}
                        </Flex>
                      </Flex>
                    ) : (
                      reference
                    );
                  }
                : undefined
            }
            filterType={filterType}
            divisionColors={divisionColors}
            quranInteraction={{
              backgrounds: suhufAyahBackgrounds,
            }}
          />
        </Flex>
        <BookAnnotationMarkers {...bookMarkers} />
      </Flex>
    );
  }
  if (panel.fileType === 'user') {
    const tab = getActivePaneTab(panel);
    if (tab?.source && tab.name)
      return (
        <FilePreview
          id={tab.source}
          name={tab.name}
          direction={panel.direction}
        />
      );
    return (
      <Suspense fallback={<Loader />}>
        <EditorViewPanel position={position} onPositionChange={savePosition} />
      </Suspense>
    );
  }
  return <WelcomePanel />;
}

function LinkDestinationPane({
  panel,
  width,
  divisionColors,
}: {
  panel: SuhufPanel;
  width: number;
  divisionColors: QuranDivisionColors;
}) {
  const { sourceLink, finishSourceLink } = useSuhufWorkspaceContext();
  const { books } = useBooks();
  const [requestedSource, setRequestedSource] = useState<string>();
  const [selected, setSelected] = useState<{
    source: string;
    uuid: number;
    language?: HadithLanguage;
  }>();
  // Selection previews do not create or replace saved pane tabs.
  const available = eligibleConnectionBooks(books);
  const source =
    available.find((book) => book.uuid === (requestedSource ?? panel.source))
      ?.uuid ?? available[0]?.uuid;
  const uuid = selected?.source === source ? selected?.uuid : undefined;
  const result = useQuery({
    queryKey: [...citationQueryKey, source, uuid, selected?.language],
    queryFn: ({ signal }) =>
      getPassageCitation(source!, uuid!, signal, selected?.language),
    enabled: Boolean(source && uuid),
    retry: false,
  });
  return (
    <Flex direction="column" flex="1" minH="0" minW="0">
      <LinkDestinationControls
        sources={available}
        source={source}
        selectedText={sourceLink?.text}
        limitMessage={
          panel.activeTabId
            ? 'The selected book temporarily takes the place of this pane’s active tab.'
            : undefined
        }
        status={
          result.isError
            ? 'Couldn’t verify the passage.'
            : (result.data?.citation.label ??
              (uuid
                ? 'Checking passage…'
                : 'Select text in the book to choose its passage.'))
        }
        canAdd={Boolean(result.data && !result.isError)}
        onSourceChange={(next) => {
          setRequestedSource(next);
          setSelected(undefined);
        }}
        onRetry={result.isError ? () => void result.refetch() : undefined}
        onAdd={() => {
          if (result.data) finishSourceLink(result.data.citation);
        }}
        onCancel={() => finishSourceLink()}
      />
      {source && (
        <PanelContent
          key={source}
          panel={
            source === panel.source && panel.fileType === 'reading'
              ? panel
              : {
                  direction: panel.direction,
                  active: false,
                  fileType: 'reading',
                  source,
                }
          }
          width={width}
          divisionColors={divisionColors}
          onDestinationSelect={(passage, language) =>
            setSelected({ source, uuid: passage.uuid, language })
          }
        />
      )}
    </Flex>
  );
}

function WorkspacePane({
  panel,
  id,
  basis,
  divisionColors,
}: {
  panel: SuhufPanel;
  id?: string;
  basis?: string;
  divisionColors: QuranDivisionColors;
}) {
  const { focusPanel, sourceLink, finishSourceLink, panels } =
    useSuhufWorkspaceContext();
  const tabs = panels.flatMap((pane) => pane.tabs ?? []);
  const documents = [getActivePaneTab(panel), ...tabs]
    .flatMap((tab) =>
      tab?.fileType === 'user' && tab.source && tab.source !== sourceLink?.file
        ? [
            {
              _id: tab.source,
              name: tab.name ?? 'Document',
              type: 'file' as const,
              fileFormat: 'document' as const,
            },
          ]
        : []
    )
    .filter(
      (file, index, files) =>
        files.findIndex((other) => other._id === file._id) === index
    );
  const { surface } = useSemanticColors();
  const [pane, width] = useParentWidth();
  const canFocus = (event: {
    target: EventTarget;
    currentTarget: EventTarget;
  }) =>
    !sourceLink &&
    !panel.active &&
    event.target instanceof Element &&
    event.currentTarget instanceof Element &&
    event.currentTarget.contains(event.target) &&
    !event.target.closest('[data-pane-tab-control]');
  const isAction = (target: EventTarget) =>
    target instanceof Element &&
    Boolean(
      target.closest(
        'button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="menuitem"], [role="option"]'
      )
    );
  const focus = (event: {
    target: EventTarget;
    currentTarget: EventTarget;
  }) => {
    if (!canFocus(event) || isAction(event.target)) return;
    focusPanel(panel.direction);
  };
  return (
    <Flex
      as="section"
      aria-label={panel.direction === 'left' ? 'Left pane' : 'Right pane'}
      data-suhuf-pane={panel.direction}
      data-active-pane={panel.active ? '' : undefined}
      ref={pane}
      id={id}
      flex={basis ?? '1'}
      minW={0}
      minH={0}
      direction="column"
      bg={surface.content}
      {...workspaceFrame}
      borderColor={surface.gutter}
      borderTopWidth="2px"
      borderTopColor={panel.active ? suhufActiveAccent : surface.gutter}
      onFocus={focus}
      onPointerDown={focus}
      onClickCapture={(event) => {
        if (canFocus(event) && isAction(event.target)) {
          // Let the control finish its click before changing pane focus.
          window.setTimeout(() => focusPanel(panel.direction), 0);
        }
      }}
    >
      {sourceLink && sourceLink.direction !== panel.direction ? (
        sourceLink.kind === 'document' ? (
          <DocumentLinkDestination
            selectedText={sourceLink.text}
            openDocuments={documents}
            limitMessage={
              panel.activeTabId
                ? 'The selected Document temporarily takes the place of this pane’s active tab.'
                : undefined
            }
            onAdd={finishSourceLink}
            onCancel={() => finishSourceLink()}
          />
        ) : (
          <LinkDestinationPane
            panel={panel}
            width={width}
            divisionColors={divisionColors}
          />
        )
      ) : (
        <PaneTabs panel={panel}>
          <PanelContent
            key={panel.activeTabId}
            panel={panel}
            width={width}
            divisionColors={divisionColors}
          />
        </PaneTabs>
      )}
    </Flex>
  );
}

export function WorkspaceSplitView({
  stacked,
  paneMinimum,
  divisionColors,
}: {
  stacked: boolean;
  paneMinimum: number;
  divisionColors: QuranDivisionColors;
}) {
  const {
    layout,
    panels,
    updateLayout,
    maximizedArea,
    sourceLink,
    finishSourceLink,
  } = useSuhufWorkspaceContext();
  const [split, { width, height }] = useWorkspacePaneSize(
    stacked ? 'height' : 'width'
  );
  const primaryId = useId();
  const ratioKey = stacked ? 'mobileSplitRatio' : 'splitRatio';
  const [selectionSizes, setSelectionSizes] = useState<{
    request: NonNullable<typeof sourceLink>;
    ratios: Partial<Record<'mobileSplitRatio' | 'splitRatio', number>>;
  }>();
  useEffect(() => {
    if (!sourceLink) setSelectionSizes(undefined);
  }, [sourceLink]);
  const [first, second] = layout[ratioKey] ?? [];
  const normalSize =
    Number.isFinite(first) && Number.isFinite(second) && first + second > 0
      ? Math.round((100 * first) / (first + second))
      : stacked
        ? 50
        : 75;
  const saved =
    sourceLink && selectionSizes?.request === sourceLink
      ? (selectionSizes.ratios[ratioKey] ?? normalSize)
      : normalSize;
  const minimum = stacked ? workspacePaneMinHeight : paneMinimum;
  const { min, max } = workspaceResizeRange(
    stacked ? height : width,
    minimum,
    minimum
  );
  const size = Math.max(min, Math.min(max, saved));
  const secondPanel = layout.isSplit || sourceLink ? panels[1] : undefined;
  useEffect(() => {
    if (!sourceLink) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) finishSourceLink();
    }
    function confirmLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('keydown', cancel);
    window.addEventListener('beforeunload', confirmLeave);
    return () => {
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('beforeunload', confirmLeave);
    };
  }, [sourceLink, finishSourceLink]);

  return (
    <Flex
      ref={split}
      w="100%"
      display={maximizedArea === 'bottom-panel' ? 'none' : 'flex'}
      flex="1"
      minW={0}
      minH={0}
      direction={stacked ? 'column' : 'row'}
    >
      <WorkspacePane
        panel={panels[0]}
        divisionColors={divisionColors}
        id={primaryId}
        basis={secondPanel ? workspacePaneBasis(size) : undefined}
      />
      {secondPanel && (
        <WorkspaceResizeHandle
          key={`${ratioKey}:${sourceLink ? 'selection' : 'workspace'}`}
          label="Resize workspace split"
          controls={primaryId}
          vertical={!stacked}
          value={size}
          min={min}
          max={max}
          onCommit={(next) => {
            if (sourceLink)
              setSelectionSizes((previous) => ({
                request: sourceLink,
                ratios: {
                  ...(previous?.request === sourceLink ? previous.ratios : {}),
                  [ratioKey]: next,
                },
              }));
            else updateLayout({ [ratioKey]: [next, 100 - next] });
          }}
        />
      )}
      {secondPanel && (
        <WorkspacePane panel={secondPanel} divisionColors={divisionColors} />
      )}
    </Flex>
  );
}

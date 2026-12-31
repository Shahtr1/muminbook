import type {
  DocumentCitation,
  HadithLanguage,
  HadithSection,
  QuranDivisionType,
  QuranRecordingSetId,
  QuranStructure,
  QuranPassage,
} from '@muminbook/core';
import {
  documentBlock,
  documentBlockText,
  isHadithCollection,
  quranAyahUuid,
  suhufFileTabLimitMessage,
} from '@muminbook/core';
import type { ResourceSummary } from '@muminbook/web/files/resources';
import type {
  Juz,
  QuranDivision,
  QuranDivisionSelection,
  Surah,
} from '@muminbook/web/reading/types';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useOpenFile } from '../hooks/useOpenFile';
import { useWorkspaceConfig } from '../hooks/useWorkspaceConfig';
import {
  connectionPositionIdentity,
  findSavedPosition,
  legacyPanePositions,
  positionKey,
  sourcePositionIdentity,
} from './workspacePositionKey';
import type {
  CitationInsertion,
  SourceLinkRequest,
  Direction,
  Suhuf,
  SuhufConfig,
  SuhufLayout,
  SuhufPanel,
  SuhufPosition,
  SuhufReadingFileSettings,
  WorkspaceFocusMode,
  ConnectionSource,
  ConnectionTarget,
  ConnectionHistoryEntry,
  ConnectionHistory,
} from '../types';
import {
  connectionId,
  activeConnectionSource,
  maxConnectionTabs,
  mergeConnectionTabs,
} from '../connections/connections';
import {
  appendConnectionHistory,
  connectionHistoryAt,
  moveConnectionHistory,
} from '../connections/connectionHistory';
import { getDocument } from '@muminbook/web/files/resources';
import {
  getPassageCitation,
  type BookAnnotation,
} from '../services/suhuf.service';
import { selectedBookAnnotationText } from '../bookAnnotationSelection';

export interface ConnectionSelection {
  source: string;
  language?: HadithLanguage;
  direction: Direction;
  passage?: Pick<QuranPassage, 'uuid'> &
    Partial<Pick<QuranPassage, 'ayahNumber' | 'divisions'>>;
  rect?: { x: number; y: number; width: number; height: number };
  play?: () => void;
  selectedText?: string;
  textOffset?: number;
  section?: HadithSection;
  intent?: 'highlight' | 'comment';
}

function selectionRect() {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return;
  const { x, y, width, height } = selection
    .getRangeAt(0)
    .getBoundingClientRect();
  return { x, y, width, height };
}
import {
  bookTabId,
  closePaneTab,
  fileTabId,
  focusPane,
  followWorkspaceSelection,
  getWorkspacePanels,
  getVisibleWorkspacePanels,
  legacyReadingFiles,
  moveWorkspaceTab,
  openWorkspaceTab,
  positionsForTabsBeingLeft,
  readingFileKey,
  selectPaneTab,
  sidebarForPanel,
} from './workspaceTabs';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { useFileWorkspaceGuard } from '../hooks/useFileWorkspaceGuard';
import { getFileWorkspace } from '../services/suhuf.service';
import { runAfterInterruption } from '@muminbook/web/navigation/interruptionGuard';

interface ReaderJump {
  direction: Direction;
  tabId: string;
  uuid: number;
  position?: SuhufPosition;
  annotation?: Pick<
    BookAnnotation,
    'selectedText' | 'section' | 'textOffset'
  > & {
    anchorOffset?: number;
  };
  revision: number;
}

interface WorkspaceData {
  suhuf: Suhuf;
  surahs: Surah[];
  juzList: Juz[];
  manzils: QuranDivision[];
  hizbs: QuranDivision[];
  rukus: QuranDivision[];
  quranStructure: QuranStructure | undefined;
}

interface WorkspaceContext extends WorkspaceData {
  sourceLink?: SourceLinkRequest;
  beginSourceLink: (request: SourceLinkRequest) => void;
  finishSourceLink: (citation?: DocumentCitation) => void;
  discardSourceLink: (file: string) => void;
  pendingCitation?: CitationInsertion;
  openCitationDocument: (
    file: ResourceSummary,
    citation: DocumentCitation,
    origin: Direction,
    signal: AbortSignal,
    quotation?: string
  ) => Promise<void>;
  takeCitation: (request: CitationInsertion) => boolean;
  connectionReplacement?: {
    sources: ConnectionSource[];
    position: SuhufPosition;
    matches?: SuhufPosition[];
    historyCursor?: number;
  };
  setConnectionReplacement: (
    destination?: WorkspaceContext['connectionReplacement']
  ) => void;
  connectionSelection?: ConnectionSelection;
  connectionPopoverOpen: boolean;
  setConnectionPopoverOpen: (open: boolean) => void;
  connectionJump?: { id: string; position: SuhufPosition; revision: number };
  clearConnectionJump: () => void;
  connectionMatches?: {
    sourceId: string;
    positions: SuhufPosition[];
    activeIndex: number;
  };
  connectionHistory?: ConnectionHistory;
  clearConnectionMatches: () => void;
  openConnections: (
    sources: ConnectionSource[],
    position: SuhufPosition,
    closeIds?: string[],
    matches?: SuhufPosition[],
    historyCursor?: number
  ) => boolean;
  navigateConnectionHistory: (index: number) => Promise<void>;
  selectConnectionSource: (id: string) => void;
  selectConnectionPassage: (
    source: string,
    passage: Pick<QuranPassage, 'uuid'>,
    direction: Direction,
    play?: () => void,
    rect?: DOMRect,
    intent?: 'highlight' | 'comment',
    language?: HadithLanguage
  ) => void;
  clearConnectionSelection: () => void;
  layout: SuhufLayout;
  panels: SuhufPanel[];
  readerJump?: ReaderJump;
  navigateToBookPassage: (
    source: string,
    position: SuhufPosition,
    annotation?: ReaderJump['annotation']
  ) => void;
  canNavigateToAyah: (origin: string, surah: number, ayah: number) => boolean;
  navigateToAyah: (origin: string, surah: number, ayah: number) => void;
  clearReaderJump: (revision: number) => void;
  recitationAyah?: number;
  getPendingRecitationAyah: () => number | undefined;
  setRecitationAyah: (uuid: number) => void;
  updateLayout: (layout: SuhufLayout) => void;
  readingFiles: Record<string, SuhufReadingFileSettings>;
  updateReadingFile: (
    source: string,
    edit: (settings: SuhufReadingFileSettings) => SuhufReadingFileSettings,
    area?: 'main' | 'connections'
  ) => void;
  onQuranReciterChanged?: (recordingSetId: QuranRecordingSetId) => void;
  recordPosition: (
    key: string,
    position: SuhufPosition,
    saveWhenIdle?: boolean
  ) => void;
  getLocalPosition: (key: string) => SuhufPosition | undefined;
  toggleSplit: () => void;
  toggleLeftSidebar: () => void;
  toggleBottomPanel: () => void;
  showReadingToolbars: boolean;
  toggleReadingToolbars: () => void;
  openFile: ReturnType<typeof useOpenFile>;
  activePersonalFileId: string | undefined;
  fileTreeFolders: SuhufConfig['fileTreeFolders'];
  setFileTreeFolderExpanded: (id: string, expanded: boolean) => void;
  openPersonalFile: (file: ResourceSummary, onLimit?: () => void) => void;
  renamePersonalFile: (id: string, name: string) => void;
  focusPanel: (direction: Direction, followSelection?: boolean) => void;
  selectTab: (direction: Direction, id: string) => void;
  closeTab: (direction: Direction, id: string) => void;
  selectDivision: (
    direction: Direction,
    division: QuranDivisionSelection
  ) => void;
  selectDivisionFilter: (direction: Direction, type: QuranDivisionType) => void;
  moveTab: (direction: Direction) => void;
  focusMode: WorkspaceFocusMode;
  setFocusMode: (mode: WorkspaceFocusMode) => void;
}

type WorkspaceFocus =
  | { mode: 'reader'; showToolbars: boolean }
  | { mode: Exclude<WorkspaceFocusMode, 'reader'> };

const SuhufWorkspaceContext = createContext<WorkspaceContext | null>(null);

export function SuhufProvider({
  children,
  onQuranReciterChanged,
  onOpenExistingSuhuf,
  ...data
}: WorkspaceData & {
  children: ReactNode;
  onQuranReciterChanged?: (recordingSetId: QuranRecordingSetId) => void;
  onOpenExistingSuhuf?: (id: string, fileId: string, name: string) => void;
}) {
  const { suhuf, surahs } = data;
  const [sourceLink, setSourceLink] = useState<SourceLinkRequest>();
  const sourceLinkRef = useRef<SourceLinkRequest | undefined>(undefined);
  const finishSourceLink = useCallback((citation?: DocumentCitation) => {
    const request = sourceLinkRef.current;
    sourceLinkRef.current = undefined;
    setSourceLink(undefined);
    request?.finish(citation);
  }, []);
  const discardSourceLink = useCallback((file: string) => {
    if (sourceLinkRef.current?.file !== file) return;
    sourceLinkRef.current = undefined;
    setSourceLink(undefined);
  }, []);
  const [pendingCitation, setPendingCitation] =
    useState<WorkspaceContext['pendingCitation']>();
  const pendingCitationRef =
    useRef<WorkspaceContext['pendingCitation']>(undefined);
  const [connectionReplacement, setConnectionReplacement] =
    useState<WorkspaceContext['connectionReplacement']>();
  const [connectionSelection, setConnectionSelection] =
    useState<ConnectionSelection>();
  const [connectionPopoverOpen, setConnectionPopoverOpen] = useState(false);
  const [connectionJump, setConnectionJump] =
    useState<WorkspaceContext['connectionJump']>();
  const [connectionMatches, setConnectionMatches] =
    useState<WorkspaceContext['connectionMatches']>();
  const connectionJumpSequence = useRef(0);
  const historyRequest = useRef(0);
  const clearConnectionJump = useCallback(
    () => setConnectionJump(undefined),
    []
  );
  const currentConnectionEntry = (): ConnectionHistoryEntry | undefined => {
    const current = currentConfig();
    const source = activeConnectionSource(current?.layout ?? {});
    if (!source) return;
    const key = positionKey(connectionPositionIdentity(source));
    const position = getLocalPosition(key) ?? current?.positions?.[key];
    if (!position || (source.kind === 'book' && position.uuid === undefined))
      return;
    return {
      source,
      position,
      ...(connectionMatches?.sourceId === connectionId(source) && {
        matches: connectionMatches.positions,
      }),
    };
  };
  const selectConnectionPassage = useCallback(
    (
      source: string,
      passage: NonNullable<ConnectionSelection['passage']>,
      direction: Direction,
      play?: () => void,
      rect?: DOMRect,
      intent?: 'highlight' | 'comment',
      language?: HadithLanguage
    ) => {
      const annotation = intent
        ? selectedBookAnnotationText(passage.uuid)
        : undefined;
      setConnectionSelection({
        source,
        language,
        passage,
        direction,
        rect: rect ?? selectionRect(),
        play,
        selectedText: intent
          ? annotation?.text
          : window.getSelection()?.toString() || undefined,
        textOffset: annotation?.textOffset,
        section: annotation?.section,
        intent,
      });
      setConnectionPopoverOpen(true);
    },
    []
  );
  const {
    saveConfig,
    savePositions,
    recordPosition,
    recordRecitationAyah,
    getPendingRecitationAyah,
    getLocalPosition,
  } = useWorkspaceConfig(suhuf._id);
  const queryClient = useQueryClient();
  const toast = useXToast();
  const guardFileWorkspace = useFileWorkspaceGuard(
    suhuf._id,
    onOpenExistingSuhuf
  );
  const currentConfig = useCallback(
    () =>
      queryClient.getQueryData<Suhuf>(['suhuf', suhuf._id])?.config ??
      suhuf.config,
    [queryClient, suhuf._id, suhuf.config]
  );
  const updateConfig = useCallback(
    (change: SuhufConfig, waitForSave = false) => {
      const current = currentConfig();
      const patch = followWorkspaceSelection(current, change);
      const positionsToSave = [
        ...positionsForTabsBeingLeft(current, patch),
        ...Object.keys(patch.positions ?? {}),
      ];
      const persistConfig = (next: SuhufConfig) =>
        positionsToSave.length
          ? savePositions(positionsToSave, next, waitForSave)
          : saveConfig(next, waitForSave);
      const migrated = legacyReadingFiles(current);
      const additions = Object.entries(migrated);
      const legacySidebar = current?.layout?.reading?.length;
      if (!additions.length && !legacySidebar) {
        return persistConfig(patch);
      }
      const readingFiles = { ...patch.readingFiles };
      for (const [key, fields] of additions) {
        readingFiles[key] = { ...fields, ...readingFiles[key] };
      }
      return persistConfig({
        ...patch,
        ...(legacySidebar && { layout: { ...patch.layout, reading: [] } }),
        readingFiles,
      });
    },
    [currentConfig, saveConfig, savePositions]
  );
  const subscribeToConfig = useCallback(
    (onChange: () => void) =>
      queryClient.getQueryCache().subscribe(({ query }) => {
        if (query.queryKey[0] === 'suhuf' && query.queryKey[1] === suhuf._id)
          onChange();
      }),
    [queryClient, suhuf._id]
  );
  // Keep the optimistic cache update and the end of the drag preview in the same render.
  const config = useSyncExternalStore(
    subscribeToConfig,
    currentConfig,
    currentConfig
  );
  const layout = config?.layout ?? {};
  const panels = getVisibleWorkspacePanels(config, suhuf.unavailableFileIds);
  const activePanel = panels.find(({ active }) => active);
  const readingFiles = { ...config?.readingFiles };
  for (const [key, migrated] of Object.entries(legacyReadingFiles(config))) {
    readingFiles[key] = { ...migrated, ...readingFiles[key] };
  }
  const [focus, setFocus] = useState<WorkspaceFocus>({ mode: null });
  const [readerJump, setReaderJump] = useState<ReaderJump>();
  const jumpSequence = useRef(0);
  const clearReaderJump = useCallback((revision: number) => {
    setReaderJump((current) =>
      current?.revision === revision ? undefined : current
    );
  }, []);
  const openFile = useOpenFile(suhuf._id, updateConfig);

  const navigateToBookPassage = useCallback(
    (
      source: string,
      position: SuhufPosition,
      annotation?: ReaderJump['annotation']
    ) => {
      const uuid = position.uuid;
      if (
        !uuid ||
        (!isQuranReadingSource(source) && !isHadithCollection(source))
      )
        return;
      runAfterInterruption(() => {
        const current = currentConfig();
        const panels = getWorkspacePanels(current);
        const findTab = (panel: SuhufPanel | undefined) =>
          panel?.tabs?.find(
            (tab) => tab.fileType === 'reading' && tab.source === source
          );
        const existing =
          findTab(panels.find((panel) => panel.active)) ??
          panels.map(findTab).find(Boolean);
        const tabId = existing?.id ?? bookTabId(source);
        const destination = openWorkspaceTab(
          current,
          { id: tabId, fileType: 'reading', source },
          {
            unavailableFileIds: suhuf.unavailableFileIds,
          }
        );
        if (!destination) {
          toast.error({ message: suhufFileTabLimitMessage });
          return;
        }
        const { direction, patch } = destination;
        const panel = getWorkspacePanels(
          patch ? { ...current, ...patch } : current
        ).find((panel) => panel.direction === direction);
        if (!panel) return;
        recordPosition(
          positionKey(sourcePositionIdentity(panel)),
          position,
          isHadithCollection(source)
        );
        if (patch) updateConfig(patch);
        setReaderJump({
          direction,
          tabId,
          uuid,
          position,
          annotation,
          revision: ++jumpSequence.current,
        });
      });
    },
    [
      currentConfig,
      recordPosition,
      suhuf.unavailableFileIds,
      toast,
      updateConfig,
    ]
  );

  const resolveAyahTarget = useCallback(
    (origin: string, surahNumber: number, ayah: number) => {
      const prefix = `${suhuf._id}:`;
      if (!origin.startsWith(prefix)) return;
      const tabId = origin.slice(prefix.length);
      const panels = getWorkspacePanels(currentConfig());
      const panel = panels.find(({ tabs }) =>
        tabs?.some(
          (tab) =>
            tab.id === tabId &&
            tab.fileType === 'reading' &&
            isQuranReadingSource(tab.source)
        )
      );
      const uuid = quranAyahUuid(surahs, surahNumber, ayah);
      if (!panel || !uuid) return;
      return { direction: panel.direction, panel, panels, tabId, uuid };
    },
    [currentConfig, suhuf._id, surahs]
  );

  const navigateToAyah = useCallback(
    (origin: string, surahNumber: number, ayah: number) => {
      const target = resolveAyahTarget(origin, surahNumber, ayah);
      if (!target) return;
      const panels = focusPane(
        target.panels.map((panel) =>
          panel.direction === target.direction
            ? selectPaneTab(panel, target.tabId)
            : panel
        ),
        target.direction
      );
      const current = currentConfig();
      const patch: SuhufConfig = {
        ...(target.direction === 'right' && !current?.layout?.isSplit
          ? { layout: { isSplit: true } }
          : {}),
        panels,
      };
      const selectedPanel = getWorkspacePanels({
        ...current,
        ...patch,
        layout: { ...current?.layout, ...patch.layout },
      }).find(({ direction }) => direction === target.direction)!;
      if (
        target.panel.activeTabId !== target.tabId ||
        !target.panel.active ||
        (target.direction === 'right' && !current?.layout?.isSplit)
      )
        updateConfig(patch);
      const positionKeyForTarget = positionKey(
        sourcePositionIdentity(selectedPanel)
      );
      recordPosition(positionKeyForTarget, {
        id: `ayah-${target.uuid}`,
        uuid: target.uuid,
        offset: 0,
      });
      const renderedAyah =
        target.panel.activeTabId === target.tabId
          ? document.querySelector<HTMLElement>(
              `[data-suhuf-pane="${target.direction}"] [data-reading-passage-uuid="${target.uuid}"]`
            )
          : null;
      if (renderedAyah) {
        renderedAyah.scrollIntoView({ block: 'start', inline: 'nearest' });
        return;
      }
      setReaderJump({
        direction: target.direction,
        tabId: target.tabId,
        uuid: target.uuid,
        revision: ++jumpSequence.current,
      });
    },
    [currentConfig, recordPosition, resolveAyahTarget, updateConfig]
  );

  const canNavigateToAyah = useCallback(
    (origin: string, surahNumber: number, ayah: number) =>
      Boolean(resolveAyahTarget(origin, surahNumber, ayah)),
    [resolveAyahTarget]
  );

  function updateReadingFile(
    source: string,
    edit: (settings: SuhufReadingFileSettings) => SuhufReadingFileSettings,
    area?: 'main' | 'connections'
  ) {
    const current = currentConfig();
    const key = readingFileKey(source, area);
    const settings = {
      ...legacyReadingFiles(current)[key],
      ...current?.readingFiles?.[key],
    };
    updateConfig({ readingFiles: { [key]: edit(settings) } });
  }

  function openPersonalFile(
    file: ResourceSummary,
    onLimit = () => toast.error({ message: suhufFileTabLimitMessage })
  ) {
    runAfterInterruption(() => {
      void guardFileWorkspace(file, () => openOwnedPersonalFile(file, onLimit));
    });
  }

  function openOwnedPersonalFile(file: ResourceSummary, onLimit: () => void) {
    const result = openWorkspaceTab(
      currentConfig(),
      {
        id: fileTabId(file._id),
        fileType: 'user',
        source: file._id,
        name: file.name,
      },
      {
        unavailableFileIds: suhuf.unavailableFileIds,
      }
    );
    if (!result) {
      onLimit();
      return;
    }
    if (result.patch) updateConfig(result.patch);
  }

  async function openCitationDocument(
    file: ResourceSummary,
    citation: DocumentCitation,
    origin: Direction,
    signal: AbortSignal,
    quotation?: string
  ) {
    const owner = await getFileWorkspace(file._id, signal);
    signal.throwIfAborted();
    if (owner && owner.suhufId !== suhuf._id) {
      throw new Error(
        `This Document is open in ${owner.title}. Close its tab there or choose another Document.`
      );
    }

    const config = currentConfig();
    const id = fileTabId(file._id);
    const isVisible = (
      config: SuhufConfig | undefined,
      unavailable?: string[]
    ) =>
      getVisibleWorkspacePanels(config, unavailable).some(
        ({ activeTabId, direction }) =>
          activeTabId === id &&
          (direction === 'left' || config?.layout?.isSplit)
      );
    const useCursor = isVisible(config, suhuf.unavailableFileIds);
    const opened = openWorkspaceTab(
      config,
      { id, fileType: 'user', source: file._id, name: file.name },
      {
        preferredDirection: origin === 'left' ? 'right' : 'left',
        unavailableFileIds: suhuf.unavailableFileIds,
      }
    );
    if (!opened) throw new Error(suhufFileTabLimitMessage);
    if (opened.patch) await updateConfig(opened.patch, true);
    signal.throwIfAborted();

    const latest = queryClient.getQueryData<Suhuf>(['suhuf', suhuf._id]);
    if (!latest || !isVisible(latest.config, latest.unavailableFileIds))
      throw new Error('The Document could not be opened. Try again.');

    const request: CitationInsertion = {
      file: file._id,
      citation,
      placement: useCursor ? 'cursor' : 'end',
      quotation,
    };
    window.getSelection()?.removeAllRanges();
    pendingCitationRef.current = request;
    setPendingCitation(request);
  }

  function focusPanel(direction: Direction, followSelection = false) {
    const config = currentConfig();
    const current = getWorkspacePanels(config);
    if (
      current.some((panel) => panel.direction === direction && panel.active)
    ) {
      if (followSelection) {
        const { layout } = followWorkspaceSelection(
          config,
          { panels: current },
          true
        );
        if (layout) updateConfig({ layout });
      }
      return;
    }
    updateConfig({ panels: focusPane(current, direction) });
  }

  function editPanel(
    direction: Direction,
    edit: (panel: SuhufPanel) => SuhufPanel
  ) {
    runAfterInterruption(() => {
      const current = getWorkspacePanels(currentConfig());
      const updated = current.map((panel) =>
        panel.direction === direction ? edit(panel) : panel
      );
      updateConfig({ panels: focusPane(updated, direction) });
    });
  }

  const updateLayout = useCallback(
    (partial: SuhufLayout) => updateConfig({ layout: partial }),
    [updateConfig]
  );

  function toggleSplit() {
    const current = currentConfig();
    const isSplit = !current?.layout?.isSplit;
    updateConfig({
      layout: { isSplit },
      ...(!isSplit && {
        panels: focusPane(getWorkspacePanels(current), 'left'),
      }),
    });
  }

  const value: WorkspaceContext = {
    sourceLink,
    beginSourceLink: (request) => {
      finishSourceLink();
      sourceLinkRef.current = request;
      setSourceLink(request);
      setConnectionPopoverOpen(false);
    },
    finishSourceLink,
    discardSourceLink,
    pendingCitation,
    openCitationDocument,
    takeCitation: (request) => {
      if (pendingCitationRef.current !== request) return false;
      pendingCitationRef.current = undefined;
      setPendingCitation(undefined);
      return true;
    },
    connectionReplacement,
    setConnectionReplacement,
    connectionSelection,
    connectionPopoverOpen,
    setConnectionPopoverOpen,
    connectionJump,
    clearConnectionJump,
    connectionMatches,
    connectionHistory: config?.connectionHistory,
    clearConnectionMatches: () => setConnectionMatches(undefined),
    openConnections: (
      sources,
      position,
      closeIds = [],
      matches,
      historyCursor
    ) => {
      const [first] = sources;
      if (!first) return false;
      const savedTabs = currentConfig()?.layout?.connectionTabs ?? [];
      const tabs = mergeConnectionTabs(savedTabs, sources, closeIds);
      if (tabs.length > maxConnectionTabs) return false;
      const tabsChanged =
        tabs.length !== savedTabs.length ||
        tabs.some((tab, index) => tab !== savedTabs[index]);
      const id = connectionId(first);
      const previous = currentConnectionEntry();
      const currentHistory = currentConfig()?.connectionHistory;
      const destination: ConnectionHistoryEntry = {
        source: first,
        position,
        ...(matches && { matches }),
      };
      const connectionHistory =
        historyCursor === undefined
          ? appendConnectionHistory(currentHistory, previous, destination)
          : currentHistory && connectionHistoryAt(currentHistory, historyCursor)
            ? moveConnectionHistory(currentHistory, previous, historyCursor)
            : undefined;
      const positions: Record<string, SuhufPosition> = {};
      const connectionTargets: Record<string, ConnectionTarget> = {};
      for (const source of sources) {
        const key = positionKey(connectionPositionIdentity(source));
        positions[key] = position;
        recordPosition(key, position);
        if (source.kind === 'book' && position.uuid !== undefined)
          connectionTargets[key] = { kind: 'book', uuid: position.uuid };
        if (source.kind === 'file')
          connectionTargets[key] = {
            kind: 'file',
            ...(position.id.startsWith('block-')
              ? {
                  blockId: position.id.slice(6),
                  ...(position.word !== undefined
                    ? { offset: position.word }
                    : {}),
                }
              : {}),
          };
      }
      updateConfig({
        positions,
        connectionTargets,
        ...(connectionHistory && { connectionHistory }),
        layout: {
          bottomTab: id,
          isBottomTabOpen: true,
          ...(tabsChanged && { connectionTabs: tabs }),
        },
      });
      setConnectionJump({
        id,
        position,
        revision: ++connectionJumpSequence.current,
      });
      setConnectionMatches(
        matches && matches.length > 1
          ? {
              sourceId: id,
              positions: matches,
              activeIndex: Math.max(
                0,
                matches.findIndex(
                  (item) =>
                    item.id === position.id &&
                    item.uuid === position.uuid &&
                    item.word === position.word &&
                    item.offset === position.offset
                )
              ),
            }
          : undefined
      );
      setConnectionPopoverOpen(false);
      return true;
    },
    navigateConnectionHistory: async (index) => {
      const history = currentConfig()?.connectionHistory;
      const entry = connectionHistoryAt(history, index);
      if (!entry) return;
      const request = ++historyRequest.current;
      try {
        if (entry.source.kind === 'file') {
          const document = await getDocument(entry.source.source);
          if (entry.position.id.startsWith('block-')) {
            const block = documentBlock(
              document.content,
              entry.position.id.slice(6)
            );
            if (
              !block ||
              (entry.position.word ?? 0) > documentBlockText(block).length
            )
              throw new Error('History location changed');
          }
        } else {
          if (entry.position.uuid === undefined)
            throw new Error('History location is missing a passage');
          await getPassageCitation(
            entry.source.source,
            entry.position.uuid,
            undefined,
            entry.position.id.startsWith('hadith-ar-') ? 'ar' : undefined
          );
        }
        if (request !== historyRequest.current) return;
        if (
          !value.openConnections(
            [entry.source],
            entry.position,
            [],
            entry.matches,
            index
          )
        )
          setConnectionReplacement({
            sources: [entry.source],
            position: entry.position,
            matches: entry.matches,
            historyCursor: index,
          });
      } catch {
        if (request === historyRequest.current)
          toast.error({ message: 'This history location is unavailable.' });
      }
    },
    selectConnectionSource: (id) => {
      const current = currentConfig();
      const source = current?.layout?.connectionTabs?.find(
        (tab) => connectionId(tab) === id
      );
      if (!source) return;
      const key = positionKey(connectionPositionIdentity(source));
      const position = getLocalPosition(key) ?? current?.positions?.[key];
      const previous = currentConnectionEntry();
      const connectionHistory =
        position && (source.kind === 'file' || position.uuid !== undefined)
          ? appendConnectionHistory(current?.connectionHistory, previous, {
              source,
              position,
            })
          : undefined;
      updateConfig({
        layout: { bottomTab: id, isBottomTabOpen: true },
        ...(connectionHistory && { connectionHistory }),
      });
      setConnectionMatches(undefined);
    },
    selectConnectionPassage,
    clearConnectionSelection: () => {
      setConnectionSelection(undefined);
      setConnectionPopoverOpen(false);
    },
    ...data,
    layout,
    panels,
    readerJump,
    canNavigateToAyah,
    navigateToAyah,
    navigateToBookPassage,
    clearReaderJump,
    recitationAyah: config?.recitationAyah,
    getPendingRecitationAyah,
    setRecitationAyah: recordRecitationAyah,
    updateLayout,
    readingFiles,
    onQuranReciterChanged,
    updateReadingFile,
    recordPosition,
    getLocalPosition,
    toggleSplit: () => runAfterInterruption(toggleSplit),
    toggleLeftSidebar: () => {
      const current = currentConfig();
      const isLeftTabOpen = !current?.layout?.isLeftTabOpen;
      const leftTab = sidebarForPanel(
        getVisibleWorkspacePanels(current, suhuf.unavailableFileIds).find(
          ({ active }) => active
        )
      );
      updateLayout({
        isLeftTabOpen,
        ...(isLeftTabOpen && leftTab && { leftTab }),
      });
    },
    toggleBottomPanel: () =>
      updateLayout({
        isBottomTabOpen: !currentConfig()?.layout?.isBottomTabOpen,
      }),
    showReadingToolbars: focus.mode !== 'reader' || focus.showToolbars,
    toggleReadingToolbars: () =>
      setFocus((current) =>
        current.mode === 'reader'
          ? { ...current, showToolbars: !current.showToolbars }
          : current
      ),
    openFile: (source) => runAfterInterruption(() => openFile(source)),
    fileTreeFolders: config?.fileTreeFolders,
    setFileTreeFolderExpanded: (id, expanded) => {
      if (currentConfig()?.fileTreeFolders?.[id] !== expanded) {
        saveConfig({ fileTreeFolders: { [id]: expanded } });
      }
    },
    activePersonalFileId:
      activePanel?.fileType === 'user' ? activePanel.source : undefined,
    openPersonalFile,
    renamePersonalFile: (id, name) => {
      const tabId = fileTabId(id);
      const current = getWorkspacePanels(currentConfig());
      if (current.some(({ tabs }) => tabs?.some((tab) => tab.id === tabId))) {
        updateConfig({
          panels: current.map((panel) => ({
            ...panel,
            tabs: panel.tabs?.map((tab) =>
              tab.id === tabId ? { ...tab, name } : tab
            ),
          })),
        });
      }
    },
    focusPanel,
    selectTab: (direction, id) => {
      editPanel(direction, (panel) => selectPaneTab(panel, id));
    },
    closeTab: (direction, id) => {
      editPanel(direction, (panel) => closePaneTab(panel, id));
    },
    moveTab: (direction) => {
      runAfterInterruption(() => {
        const config = currentConfig();
        const source = panels.find((panel) => panel.direction === direction)!;
        if (!source.activeTabId) return;
        const fullPanels = getWorkspacePanels(config).map((panel) =>
          panel.direction === direction
            ? selectPaneTab(panel, source.activeTabId ?? null)
            : panel
        );
        const move = moveWorkspaceTab(
          { ...config, panels: fullPanels },
          direction
        );
        if (!move) {
          toast.error({
            message: 'Close a tab in the other pane before moving this one.',
          });
          return;
        }
        const identity = sourcePositionIdentity(source);
        const key = positionKey(identity);
        const position = findSavedPosition(
          config?.positions,
          identity,
          legacyPanePositions(direction, identity)
        );
        if (position && !getLocalPosition(key) && !config?.positions?.[key])
          recordPosition(key, position);
        updateConfig(move.patch);
      });
    },
    focusMode: focus.mode,
    setFocusMode: (mode) =>
      setFocus((current) => {
        if (current.mode === mode) return current;
        return mode === 'reader' ? { mode, showToolbars: false } : { mode };
      }),
    selectDivision: (direction, division) => {
      const source = getVisibleWorkspacePanels(
        currentConfig(),
        suhuf.unavailableFileIds
      ).find((panel) => panel.direction === direction)?.source;
      if (source)
        updateReadingFile(source, () => ({
          division,
          divisionFilter: division.divisionType,
        }));
    },
    selectDivisionFilter: (direction, divisionFilter) => {
      const source = getVisibleWorkspacePanels(
        currentConfig(),
        suhuf.unavailableFileIds
      ).find((panel) => panel.direction === direction)?.source;
      if (source) updateReadingFile(source, () => ({ divisionFilter }));
    },
  };

  return (
    <SuhufWorkspaceContext.Provider value={value}>
      {children}
    </SuhufWorkspaceContext.Provider>
  );
}

export function useSuhufWorkspaceContext() {
  const ctx = useContext(SuhufWorkspaceContext);
  if (!ctx)
    throw new Error(
      'useSuhufWorkspaceContext must be used inside SuhufProvider'
    );
  return ctx;
}

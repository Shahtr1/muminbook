import type { BookReaderStrategy } from '../components/workspace/panes/workspacePaneTypes';
import type {
  DocumentCitation,
  HadithLanguage,
  HadithSection,
  QuranDivisionType,
  QuranPassage,
  QuranRecordingSetId,
  QuranStructure,
} from '@muminbook/core';
import type { ResourceSummary } from '@muminbook/web/files/resources';
import type {
  Juz,
  QuranDivision,
  QuranDivisionSelection,
  Surah,
} from '@muminbook/web/reading/types';
import type { useOpenFile } from '../hooks/useOpenFile';
import type { BookAnnotation } from '../services/suhuf.service';
import type {
  CitationInsertion,
  ConnectionHistory,
  ConnectionSource,
  Direction,
  SourceLinkRequest,
  Suhuf,
  SuhufConfig,
  SuhufLayout,
  SuhufPanel,
  SuhufPosition,
  SuhufReadingFileSettings,
  MaximizedWorkspaceArea,
} from '../types';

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

export interface ReaderJump {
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

export interface WorkspaceData {
  suhuf: Suhuf;
  surahs: Surah[];
  juzList: Juz[];
  manzils: QuranDivision[];
  hizbs: QuranDivision[];
  rukus: QuranDivision[];
  quranStructure: QuranStructure | undefined;
}

export interface WorkspaceContext extends WorkspaceData {
  bookReaderStrategies: readonly BookReaderStrategy[];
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
  maximizedArea: MaximizedWorkspaceArea;
  setMaximizedArea: (area: MaximizedWorkspaceArea) => void;
}

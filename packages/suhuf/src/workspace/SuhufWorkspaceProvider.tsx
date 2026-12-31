import type { BookReaderStrategy } from '../components/workspace/panes/workspacePaneTypes';
import type { QuranRecordingSetId } from '@muminbook/core';
import type { ReactNode } from 'react';
import { useWorkspaceCitations } from './hooks/useWorkspaceCitations';
import { useWorkspaceConnections } from './hooks/useWorkspaceConnections';
import { useWorkspacePanes } from './hooks/useWorkspacePanes';
import { useWorkspaceReaderNavigation } from './hooks/useWorkspaceReaderNavigation';
import { useWorkspaceSettings } from './hooks/useWorkspaceSettings';
import { SuhufWorkspaceContext } from './SuhufWorkspaceContext';
import type { WorkspaceContext, WorkspaceData } from './workspaceTypes';

export function SuhufWorkspaceProvider({
  children,
  bookReaderStrategies,
  onQuranReciterChanged,
  onOpenExistingSuhuf,
  ...data
}: WorkspaceData & {
  children: ReactNode;
  bookReaderStrategies: readonly BookReaderStrategy[];
  onQuranReciterChanged?: (recordingSetId: QuranRecordingSetId) => void;
  onOpenExistingSuhuf?: (id: string, fileId: string, name: string) => void;
}) {
  const settings = useWorkspaceSettings(data.suhuf);
  const connections = useWorkspaceConnections(settings);
  const citations = useWorkspaceCitations(
    data.suhuf,
    settings,
    connections.setConnectionPopoverOpen
  );
  const readerNavigation = useWorkspaceReaderNavigation(data, settings);
  const panes = useWorkspacePanes(data.suhuf, settings, onOpenExistingSuhuf);
  const value: WorkspaceContext = {
    bookReaderStrategies,
    ...data,
    ...connections,
    ...citations,
    ...readerNavigation,
    ...panes,
    layout: settings.layout,
    panels: settings.panels,
    recitationAyah: settings.config?.recitationAyah,
    getPendingRecitationAyah: settings.getPendingRecitationAyah,
    setRecitationAyah: settings.recordRecitationAyah,
    updateLayout: settings.updateLayout,
    readingFiles: settings.readingFiles,
    onQuranReciterChanged,
    updateReadingFile: settings.updateReadingFile,
    recordPosition: settings.recordPosition,
    getLocalPosition: settings.getLocalPosition,
  };
  return (
    <SuhufWorkspaceContext.Provider value={value}>
      {children}
    </SuhufWorkspaceContext.Provider>
  );
}

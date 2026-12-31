import type { DocumentCitation } from '@muminbook/core';
import { suhufFileTabLimitMessage } from '@muminbook/core';
import type { ResourceSummary } from '@muminbook/web/files/resources';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { getFileWorkspace } from '../../services/suhuf.service';
import type {
  CitationInsertion,
  Direction,
  SourceLinkRequest,
  Suhuf,
  SuhufConfig,
} from '../../types';
import {
  fileTabId,
  getVisibleWorkspacePanels,
  openWorkspaceTab,
} from '../workspaceTabs';

import type { WorkspaceContext } from '../workspaceTypes';
import type { useWorkspaceSettings } from './useWorkspaceSettings';

export function useWorkspaceCitations(
  suhuf: Suhuf,
  {
    currentConfig,
    updateConfig,
  }: Pick<
    ReturnType<typeof useWorkspaceSettings>,
    'currentConfig' | 'updateConfig'
  >,
  setConnectionPopoverOpen: (open: boolean) => void
) {
  const queryClient = useQueryClient();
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
  return {
    sourceLink,
    beginSourceLink: (request: SourceLinkRequest) => {
      finishSourceLink();
      sourceLinkRef.current = request;
      setSourceLink(request);
      setConnectionPopoverOpen(false);
    },
    finishSourceLink,
    discardSourceLink,
    pendingCitation,
    openCitationDocument,
    takeCitation: (request: CitationInsertion) => {
      if (pendingCitationRef.current !== request) return false;
      pendingCitationRef.current = undefined;
      setPendingCitation(undefined);
      return true;
    },
  };
}

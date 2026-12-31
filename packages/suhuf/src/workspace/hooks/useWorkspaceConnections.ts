import type { HadithLanguage } from '@muminbook/core';
import { documentBlock, documentBlockText } from '@muminbook/core';
import { getDocument } from '@muminbook/web/files/resources';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useCallback, useRef, useState } from 'react';
import { selectedBookAnnotationText } from '../../bookAnnotationSelection';
import {
  appendConnectionHistory,
  connectionHistoryAt,
  moveConnectionHistory,
} from '../../connections/connectionHistory';
import {
  activeConnectionSource,
  connectionId,
  maxConnectionTabs,
  mergeConnectionTabs,
} from '../../connections/connections';
import { getPassageCitation } from '../../services/suhuf.service';
import type {
  ConnectionHistoryEntry,
  ConnectionTarget,
  Direction,
  SuhufPosition,
} from '../../types';
import {
  connectionPositionIdentity,
  positionKey,
} from '../workspacePositionKey';
import type { ConnectionSelection, WorkspaceContext } from '../workspaceTypes';
import type { useWorkspaceSettings } from './useWorkspaceSettings';

function selectionRect() {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return;
  const { x, y, width, height } = selection
    .getRangeAt(0)
    .getBoundingClientRect();
  return { x, y, width, height };
}

export function useWorkspaceConnections({
  currentConfig,
  updateConfig,
  recordPosition,
  getLocalPosition,
  config,
}: Pick<
  ReturnType<typeof useWorkspaceSettings>,
  | 'currentConfig'
  | 'updateConfig'
  | 'recordPosition'
  | 'getLocalPosition'
  | 'config'
>) {
  const toast = useXToast();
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
  const openConnections: WorkspaceContext['openConnections'] = (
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
  };
  const navigateConnectionHistory: WorkspaceContext['navigateConnectionHistory'] =
    async (index) => {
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
          !openConnections(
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
    };
  return {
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
    openConnections,
    navigateConnectionHistory,
    selectConnectionSource: (id: string) => {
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
  };
}

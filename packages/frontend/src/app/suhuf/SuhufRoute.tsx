import { createPortal } from 'react-dom';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { Flex, IconButton } from '@chakra-ui/react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { LuDownload } from 'react-icons/lu';
import { useQueryClient } from '@tanstack/react-query';
import type { QuranRecordingSetId } from '@muminbook/core';
import {
  loadQuranChapterAudio,
  quranChapterRecordingId,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import {
  Suhuf,
  useSuhufPlaybackAppearance,
  usePendingSuhufAyah,
  type SuhufRecitationPlayer,
} from '@muminbook/suhuf';
import {
  SadaPlaybackElapsed,
  SadaPlaybackSession,
  SadaWidget,
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
  useSadaPlaybackTransport,
  useUpdatePlaybackSessions,
} from '@muminbook/sada';
import { useCallback } from 'react';
import { useOpenSuhuf } from './hooks/useOpenSuhuf';
import { useOpenLibrarySource } from './hooks/useOpenLibrarySource';
import { suhufPlaybackSessionId } from './suhufPlaybackSessionId';
import { QuranPlaybackReference } from './QuranPlaybackReference';
import type { WindowOutletContext } from '../windows/types';
import { isAndroidApp } from '../platform/platform';
import { androidSuhufDownloadsPath } from './androidSuhufPaths';

export function SuhufRoute({
  onSuhufRenamed,
}: {
  onSuhufRenamed: () => void | Promise<void>;
}) {
  const { id } = useParams<'id'>();
  return (
    <SadaPlaybackSession id={suhufPlaybackSessionId(id)}>
      <SuhufWindow id={id} onSuhufRenamed={onSuhufRenamed} />
    </SadaPlaybackSession>
  );
}

function SuhufWindow({
  id,
  onSuhufRenamed,
}: {
  id?: string;
  onSuhufRenamed: () => void | Promise<void>;
}) {
  const { headerSlot, tabBarActionsSlot, setWindowChromeHidden } =
    useOutletContext<WindowOutletContext>();
  const openNewSuhuf = useOpenSuhuf();
  const openLibrarySource = useOpenLibrarySource();
  const playback = useSadaPlaybackSelector((state) => ({
    origin: state.origin,
    surah: state.queue[state.index]?.surah,
    finished: state.finished,
  }));
  const { track, controls } = useSadaPlaybackTransport();
  const dispatchPlayback = useSadaPlaybackDispatch();
  const queryClient = useQueryClient();
  const updatePlaybackSessions = useUpdatePlaybackSessions();
  const startRecitation = useCallback<
    NonNullable<SuhufRecitationPlayer['start']>
  >(
    (
      queue,
      index: number,
      position: number,
      origin: string,
      paused?: boolean
    ) => {
      dispatchPlayback({
        type: 'start',
        queue,
        index,
        position,
        origin,
        paused,
      });
    },
    [dispatchPlayback]
  );
  const onQuranReciterChanged = useCallback(
    (recordingSetId: QuranRecordingSetId) => {
      const reciter = queryClient
        .getQueryData(quranRecitationCatalog.queryKey)
        ?.find(({ id }) => id === recordingSetId);
      if (!reciter) return;
      updatePlaybackSessions((session, state) => {
        const current = state.queue[state.index];
        if (
          !session.startsWith(suhufPlaybackSessionId()) ||
          !state.origin ||
          !current?.recordingSetId ||
          current.recordingSetId === recordingSetId
        )
          return;
        const queue = state.queue.map((track) => ({
          ...track,
          id: quranChapterRecordingId(recordingSetId, track.surah),
          reciter: reciter.name,
          recordingSetId,
          loadAudio: () =>
            loadQuranChapterAudio(queryClient, {
              recordingSetId,
              surah: track.surah,
            }),
        }));
        return {
          type: 'start',
          queue,
          index: state.index,
          position: state.position,
          origin: state.origin,
          paused: true,
        };
      });
    },
    [queryClient, updatePlaybackSessions]
  );

  return (
    <Suhuf
      suhufId={id}
      onOpenNewSuhuf={openNewSuhuf}
      onOpenExistingSuhuf={(_suhufId, fileId, name) => {
        void openLibrarySource('file', fileId, name);
      }}
      onSuhufRenamed={onSuhufRenamed}
      onFocusModeChange={setWindowChromeHidden}
      onQuranReciterChanged={onQuranReciterChanged}
      recitationPlayer={{
        ...playback,
        status: controls.status,
        transport: {
          ...controls,
          disabled: !track,
          elapsed: track && <SadaPlaybackElapsed />,
        },
        start: startRecitation,
        widget: <SuhufRailPlayback />,
      }}
      renderHeader={(controls) =>
        headerSlot
          ? createPortal(
              isAndroidApp ? (
                <Flex align="center">
                  <Tooltip content="Offline Library">
                    <IconButton
                      asChild
                      aria-label="Offline Library"
                      data-window-header-control=""
                      size="xs"
                      variant="ghost"
                    >
                      <Link to={androidSuhufDownloadsPath}>
                        <LuDownload />
                      </Link>
                    </IconButton>
                  </Tooltip>
                  {controls}
                </Flex>
              ) : (
                controls
              ),
              headerSlot
            )
          : null
      }
      renderTabBarActions={
        tabBarActionsSlot
          ? (controls) => createPortal(controls, tabBarActionsSlot)
          : undefined
      }
    />
  );
}

function SuhufRailPlayback() {
  const appearance = useSuhufPlaybackAppearance();
  const selection = usePendingSuhufAyah();
  return (
    <SadaWidget
      variant="rail"
      appearance={appearance}
      showIdle
      transportDisabled={Boolean(selection)}
    >
      <QuranPlaybackReference />
    </SadaWidget>
  );
}

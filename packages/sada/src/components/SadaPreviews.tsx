import { Box, Stack } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useState } from 'react';
import type { QuranRecitationStyle } from '@muminbook/core';
import { previewRecitations, sampleQueue } from '../previewCatalog';
import { SadaPlaybackProvider } from '../playback/SadaPlaybackProvider';
import { initialPlayback } from '../playback/playback';
import { sadaWindowAppearance } from '../sadaIdentity';
import { SadaWidget, type SadaWidgetAppearance } from './SadaWidget';
import { SadaWindow } from './SadaWindow';
import { SadaPlaybackModes, SadaVolumeControl } from './SadaPlaybackModes';
import { useSadaPalette } from '../hooks/useSadaPalette';
import { sadaName } from '../sadaName';
import { SadaAyahOverlay } from './SadaNowPlayingAyat';
import {
  DownloadAction,
  recordingDownloadGroup,
  SadaDownloadLibrary,
  SadaDownloadSettings,
} from './SadaDownloads';
import type { SadaDownloads } from '../library/downloads';
import { SadaReciterStyles } from './SadaBrowseTabs';
import { SadaLibrary } from './SadaLibrary';
import { SadaOnlineAccess } from './SadaOnlineAccess';

export function SadaReciterStylesPreview() {
  const palette = useSadaPalette();
  const [style, setStyle] = useState<QuranRecitationStyle>('Murattal');
  return (
    <Box className="sada-ui" style={palette}>
      <SadaLibrary hasItems>
        <header>
          <SadaReciterStyles
            value={style}
            onChange={setStyle}
            count={style === 'Murattal' ? 18 : 1}
          />
        </header>
      </SadaLibrary>
    </Box>
  );
}

export function SadaDownloadsPreview() {
  return (
    <WindowAppearanceContext.Provider value={sadaWindowAppearance}>
      <ModalProvider>
        <DownloadsPreview />
      </ModalProvider>
    </WindowAppearanceContext.Provider>
  );
}

function DownloadsPreview() {
  const palette = useSadaPalette();
  const modal = useModal();
  const [step, setStep] = useState<
    'empty' | 'queued' | 'downloading' | 'ready' | 'failed'
  >('empty');
  const [mobileData, setMobileData] = useState(false);
  const [online, setOnline] = useState(false);
  const group = recordingDownloadGroup(previewRecitations[0]);
  const downloads: SadaDownloads = {
    entries:
      step === 'empty'
        ? []
        : [
            {
              ...group,
              queued: step === 'queued',
              downloading: step === 'downloading',
              ready: step === 'ready' ? group.tracks : [],
              failed: step === 'failed',
              failures:
                step === 'failed'
                  ? {
                      [group.tracks[0].id]:
                        'The audio transfer was interrupted',
                    }
                  : undefined,
            },
          ],
    pending: false,
    failed: false,
    retry: () => {},
    mobileData,
    setMobileData,
    progress: () => ({
      ready: step === 'ready',
      queued: step === 'queued',
      downloading: step === 'downloading',
      fraction: step === 'downloading' ? 0.6 : 0,
    }),
    save: () => setStep('queued'),
    cancel: () => setStep('empty'),
    remove: async ({ tracks }) => {
      const confirmed = await modal.confirm({
        title: 'Remove download?',
        body: 'Remove the sample recitation from this device?',
        yesLabel: 'Remove',
      });
      if (!confirmed) return [];
      setStep('empty');
      return tracks.map(({ id }) => id);
    },
  };
  return (
    <SadaPlaybackProvider preview>
      <Box className="sada-ui sada-window" style={palette}>
        <Stack p={3} direction="row" align="center" flexWrap="wrap">
          <SadaDownloadSettings downloads={downloads} />
          <DownloadAction group={group} downloads={downloads} />
          {step === 'queued' && (
            <button type="button" onClick={() => setStep('downloading')}>
              Start sample download
            </button>
          )}
          {step === 'downloading' && (
            <>
              <button type="button" onClick={() => setStep('ready')}>
                Finish sample download
              </button>
              <button type="button" onClick={() => setStep('failed')}>
                Fail sample download
              </button>
            </>
          )}
        </Stack>
        <SadaOnlineAccess
          status={online ? 'ready' : 'unavailable'}
          onOpen={() => setOnline(false)}
          onRetry={() => setOnline(true)}
        />
        <SadaDownloadLibrary downloads={downloads} />
      </Box>
    </SadaPlaybackProvider>
  );
}

function WindowPreview({
  now,
  onViewChange,
}: {
  now: boolean;
  onViewChange: (view: boolean) => void;
}) {
  const [listOpen, setListOpen] = useState(false);
  return (
    <WindowAppearanceContext.Provider value={sadaWindowAppearance}>
      <Box
        h="540px"
        display="flex"
        minW={0}
        overflow="hidden"
        borderRadius="lg"
      >
        <SadaWindow
          catalog={previewRecitations}
          nowPlaying={now}
          listOpen={listOpen}
          onViewChange={onViewChange}
          onListChange={setListOpen}
        />
      </Box>
    </WindowAppearanceContext.Provider>
  );
}

const previewState = { ...initialPlayback, queue: sampleQueue, position: 8 };
const queueReciter = sampleQueue[0].reciter;
const reciterQueue = previewRecitations.filter(
  ({ reciter }) => reciter === queueReciter
);
const windowPreviewState = {
  ...previewState,
  queue: reciterQueue,
  queueReciter,
  index: reciterQueue.indexOf(sampleQueue[0]),
};

export function SadaLoaderPreview() {
  return (
    <WindowAppearanceContext.Provider value={sadaWindowAppearance}>
      <Loader height="5rem" role="status" aria-label="Loading Sada" />
    </WindowAppearanceContext.Provider>
  );
}

export function SadaPlaybackModesPreview() {
  const palette = useSadaPalette();
  return (
    <SadaPlaybackProvider preview initial={previewState}>
      <Box className="sada-ui sada-widget sada-modes-preview" style={palette}>
        <SadaPlaybackModes />
        <SadaVolumeControl />
      </Box>
    </SadaPlaybackProvider>
  );
}

const openingPreview = [
  {
    number: 1,
    arabic: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
    translation:
      'In the name of Allāh, the Entirely Merciful, the Especially Merciful.',
  },
  {
    number: 2,
    arabic: 'اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَ',
    translation: '[All] praise is [due] to Allāh, Lord of the worlds.',
  },
  {
    number: 3,
    arabic: 'الرَّحْمٰنِ الرَّحِيْمِ',
    translation: 'The Entirely Merciful, the Especially Merciful,',
  },
];

export function SadaAyahOverlayPreview() {
  const palette = useSadaPalette();
  const [current, setCurrent] = useState(2);
  return (
    <Box
      className="sada-ui sada-window sada-now"
      data-now-playing="true"
      style={palette}
      h="420px"
    >
      <label className="sada-now-recording">
        Ayah
        <select
          value={current}
          onChange={(event) => setCurrent(Number(event.target.value))}
        >
          {openingPreview.map(({ number }) => (
            <option key={number} value={number}>
              {number}
            </option>
          ))}
        </select>
      </label>
      <SadaAyahOverlay surah={1} current={current} passages={openingPreview} />
    </Box>
  );
}

export function SadaWindowPreview() {
  const [now, setNow] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <Stack gap="3">
      <label>
        Playback sample{' '}
        <select
          value={failed ? 'failed' : 'ready'}
          onChange={(event) => {
            const nextFailed = event.currentTarget.value === 'failed';
            setFailed(nextFailed);
            setNow(nextFailed);
          }}
        >
          <option value="ready">Ready to play</option>
          <option value="failed">Recitation unavailable</option>
        </select>
      </label>
      <SadaPlaybackProvider
        preview
        key={String(failed)}
        initial={{
          ...windowPreviewState,
          status: failed ? 'failed' : 'paused',
        }}
      >
        <WindowPreview now={now} onViewChange={setNow} />
      </SadaPlaybackProvider>
    </Stack>
  );
}

export function SadaWidgetPreview({
  rail = false,
  idle = false,
  appearance,
  showOpenSada = true,
}: {
  rail?: boolean;
  idle?: boolean;
  appearance?: SadaWidgetAppearance;
  showOpenSada?: boolean;
} = {}) {
  const [open, setOpen] = useState(false);
  const openNowPlaying = () => setOpen(true);
  return (
    <SadaPlaybackProvider
      preview
      initial={idle ? initialPlayback : previewState}
    >
      <Stack gap="4">
        <Stack gap="4" role="group" aria-label={`${sadaName} widget previews`}>
          {rail ? (
            <Box w="40px">
              <SadaWidget
                variant="rail"
                appearance={appearance}
                showIdle={idle}
                onOpenSada={showOpenSada ? openNowPlaying : undefined}
              >
                <span>2:255</span>
              </SadaWidget>
            </Box>
          ) : (
            <>
              <Box maxW="220px">
                <SadaWidget variant="vertical" onOpenSada={openNowPlaying} />
              </Box>
              <SadaWidget variant="horizontal" onOpenSada={openNowPlaying} />
              <Box maxW="360px">
                <SadaWidget variant="card" onOpenSada={openNowPlaying} />
              </Box>
            </>
          )}
        </Stack>
        {open && <WindowPreview now={open} onViewChange={setOpen} />}
      </Stack>
    </SadaPlaybackProvider>
  );
}

export function SadaRailWidgetPreview({
  appearance,
  showOpenSada,
}: { appearance?: SadaWidgetAppearance; showOpenSada?: boolean } = {}) {
  const [idle, setIdle] = useState(false);
  return (
    <Stack gap="3">
      <label>
        Playback sample{' '}
        <select
          value={idle ? 'idle' : 'playing'}
          onChange={(event) => setIdle(event.currentTarget.value === 'idle')}
        >
          <option value="idle">Idle</option>
          <option value="playing">Playing</option>
        </select>
      </label>
      <SadaWidgetPreview
        rail
        idle={idle}
        appearance={appearance}
        showOpenSada={showOpenSada}
      />
    </Stack>
  );
}

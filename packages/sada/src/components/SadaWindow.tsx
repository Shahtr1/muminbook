import { Dialog, Portal } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
} from 'react';
import type { Recitation } from '../library/catalog';
import type { SadaDownloads } from '../library/downloads';
import { useSadaPalette } from '../hooks/useSadaPalette';
import { LuChevronDown } from '../icons/SadaIcons';
import type { OfflineSadaText } from '../playback/hooks/useSadaNowPlayingAyah';
import { sadaName } from '../sadaName';
import type {
  SadaPlaylist,
  SadaWorkspace,
  SadaWorkspaceConfig,
} from '../sadaWorkspace';
import { SadaAction } from './SadaAction';
import { SadaBrowse } from './SadaBrowse';
import { SadaDownloadLibrary } from './SadaDownloads';
import { SadaOnlineAccess } from './SadaOnlineAccess';
import { SadaDock } from './window/SadaDock';
import { SadaNowPlayingHero } from './window/SadaNowPlayingHero';
import {
  SadaRecitations,
  type PlaylistSelection,
} from './window/SadaRecitations';
import './sada.css';

export function SadaWindow({
  nowPlaying,
  listOpen,
  catalog = [],
  workspace,
  onWorkspaceChange,
  onSavePlaylist,
  onViewChange,
  onListChange,
  downloads,
  downloadsOnly = false,
  onlineAccess,
  offlineText,
  allowOnlineText,
  offlineEditionKey,
}: {
  nowPlaying: boolean;
  listOpen: boolean;
  catalog?: readonly Recitation[];
  workspace?: SadaWorkspace;
  downloads?: SadaDownloads;
  downloadsOnly?: boolean;
  onlineAccess?: ComponentProps<typeof SadaOnlineAccess>;
  offlineText?: OfflineSadaText;
  allowOnlineText?: boolean;
  offlineEditionKey?: string;
  onWorkspaceChange?: (patch: Partial<SadaWorkspaceConfig>) => void;
  onSavePlaylist?: (
    playlist: SadaPlaylist,
    editing: boolean
  ) => Promise<unknown>;
  onViewChange: (nowPlaying: boolean) => void;
  onListChange: (open: boolean) => void;
}) {
  const palette = useSadaPalette();
  const listId = useId();
  const listTrigger = useRef<HTMLButtonElement>(null);
  const playlistTrigger = useRef<HTMLButtonElement>(null);
  const [playlist, setPlaylist] = useState<PlaylistSelection>();
  const [downloadsSelected, setDownloadsSelected] = useState(false);
  const [downloadCategory, setDownloadCategory] =
    useState<SadaWorkspaceConfig['category']>('Surahs');
  const downloadToggle = useRef<HTMLButtonElement>(null);
  const restoreDownloadToggleFocus = useRef(false);
  const showDownloads = Boolean(
    downloads && (downloadsOnly || downloadsSelected)
  );
  const downloadsLoading = downloadsOnly && downloads?.pending;
  const browseTrigger = useRef<HTMLButtonElement>(null);
  const nowPanel = useRef<HTMLElement>(null);
  const viewChanged = useRef(nowPlaying);

  useLayoutEffect(() => {
    if (!restoreDownloadToggleFocus.current) return;
    restoreDownloadToggleFocus.current = false;
    downloadToggle.current?.focus({ preventScroll: true });
  }, [showDownloads]);

  useLayoutEffect(() => {
    if (viewChanged.current === nowPlaying) return;
    viewChanged.current = nowPlaying;
    if (nowPlaying) nowPanel.current?.focus({ preventScroll: true });
    else browseTrigger.current?.focus();
  }, [nowPlaying]);

  return (
    <main
      aria-label={sadaName}
      className="sada-ui sada-window"
      data-now-playing={nowPlaying}
      data-downloads-only={downloadsOnly || undefined}
      style={palette}
    >
      {onlineAccess && <SadaOnlineAccess {...onlineAccess} />}
      {downloadsLoading ? (
        <Loader role="status" aria-label="Loading Sada" flex={1} minH={0} />
      ) : (
        <div className="sada-window-layout">
          <div className="sada-main">
            {!downloadsOnly && (
              <div className="sada-viewbar">
                <div
                  className="sada-toggle"
                  role="group"
                  aria-label={`${sadaName} view`}
                >
                  <button
                    type="button"
                    aria-pressed={!nowPlaying}
                    onClick={() => onViewChange(false)}
                  >
                    Browse
                  </button>
                  <button
                    type="button"
                    aria-pressed={nowPlaying}
                    onClick={() => onViewChange(true)}
                  >
                    Now Playing
                  </button>
                </div>
              </div>
            )}
            {!nowPlaying && downloads && showDownloads && (
              <SadaDownloadLibrary
                downloads={downloads}
                initialCategory={downloadCategory}
                downloadToggleRef={downloadToggle}
                onShowCatalog={
                  downloadsOnly
                    ? undefined
                    : (category) => {
                        if (workspace && category !== workspace.category)
                          onWorkspaceChange?.({
                            category,
                            reciter: '',
                            search: '',
                          });
                        restoreDownloadToggleFocus.current = true;
                        setDownloadsSelected(false);
                      }
                }
              />
            )}
            {!downloadsOnly && (
              <SadaBrowse
                hidden={nowPlaying || showDownloads}
                downloads={downloads}
                onOpenDownloads={
                  downloads
                    ? (category) => {
                        setDownloadCategory(category);
                        restoreDownloadToggleFocus.current = true;
                        setDownloadsSelected(true);
                      }
                    : undefined
                }
                downloadToggleRef={showDownloads ? undefined : downloadToggle}
                catalog={catalog}
                workspace={workspace}
                onWorkspaceChange={onWorkspaceChange}
                onSavePlaylist={onSavePlaylist}
                onOpenPlaylist={(selection, trigger) => {
                  playlistTrigger.current = trigger;
                  setPlaylist(selection);
                  onListChange(true);
                }}
              />
            )}
            <section
              className="sada-now sada-scroll"
              aria-label="Now Playing"
              ref={nowPanel}
              tabIndex={-1}
              hidden={!nowPlaying}
            >
              <header className="sada-now-header">
                <SadaAction
                  label={downloadsOnly ? 'Downloads' : 'Browse'}
                  onClick={() => onViewChange(false)}
                >
                  <LuChevronDown />
                </SadaAction>
              </header>
              {nowPlaying && (
                <SadaNowPlayingHero
                  downloadsOnly={downloadsOnly}
                  offlineText={offlineText}
                  allowOnlineText={allowOnlineText}
                  offlineEditionKey={offlineEditionKey}
                />
              )}
            </section>
          </div>
          <SadaDock
            listOpen={listOpen}
            onListChange={(open) => {
              if (open) {
                playlistTrigger.current = null;
                setPlaylist(undefined);
              }
              onListChange(open);
            }}
            onViewChange={onViewChange}
            browseTrigger={browseTrigger}
            listTrigger={listTrigger}
          />
        </div>
      )}
      <Dialog.Root
        open={listOpen}
        ids={{ content: listId }}
        motionPreset="none"
        onOpenChange={({ open }) => onListChange(open)}
        finalFocusEl={() => playlistTrigger.current ?? listTrigger.current}
        unmountOnExit
        lazyMount
      >
        <Portal>
          <Dialog.Backdrop className="sada-dialog-backdrop" style={palette} />
          <Dialog.Positioner className="sada-playing-list-positioner">
            <SadaRecitations
              catalog={catalog}
              playlist={playlist}
              palette={palette}
            />
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </main>
  );
}

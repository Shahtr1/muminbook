import { Suhuf } from '@muminbook/suhuf';
import { createPortal } from 'react-dom';
import { useOutletContext } from 'react-router-dom';
import type { WindowOutletContext } from '../../../windows/types';
import { useOpenLibrarySource } from '../hooks/useOpenLibrarySource';
import { useOpenSuhuf } from '../hooks/useOpenSuhuf';
import { useSuhufWindowPlayback } from '../hooks/useSuhufWindowPlayback';

export function SuhufWindow({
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
  const { recitationPlayer, onQuranReciterChanged } = useSuhufWindowPlayback();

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
      recitationPlayer={recitationPlayer}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
      renderTabBarActions={
        tabBarActionsSlot
          ? (controls) => createPortal(controls, tabBarActionsSlot)
          : undefined
      }
    />
  );
}

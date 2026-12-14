import { createPortal } from 'react-dom';
import { useOutletContext, useParams } from 'react-router-dom';
import { Suhuf } from '@muminbook/suhuf';
import { useOpenSuhuf } from './hooks/useOpenSuhuf';
import type { WindowOutletContext } from '../windows/types';

export function SuhufRoute({
  onSuhufRenamed,
}: {
  onSuhufRenamed: () => void | Promise<void>;
}) {
  const { headerSlot, setWindowChromeHidden } =
    useOutletContext<WindowOutletContext>();
  const { id } = useParams<'id'>();
  const openNewSuhuf = useOpenSuhuf();

  return (
    <Suhuf
      suhufId={id}
      onOpenNewSuhuf={openNewSuhuf}
      onSuhufRenamed={onSuhufRenamed}
      onFocusModeChange={setWindowChromeHidden}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
    />
  );
}

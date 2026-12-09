import { createPortal } from 'react-dom';
import { useOutletContext, useParams } from 'react-router-dom';
import { Suhuf } from '@/features/suhuf/Suhuf';
import { useOpenSuhuf } from './hooks/useOpenSuhuf';

export function SuhufRoute({ onSuhufRenamed }: { onSuhufRenamed: () => void }) {
  const headerSlot = useOutletContext<HTMLDivElement | null>();
  const { id } = useParams<'id'>();
  const openNewSuhuf = useOpenSuhuf();

  return (
    <Suhuf
      suhufId={id}
      onOpenNewSuhuf={openNewSuhuf}
      onSuhufRenamed={onSuhufRenamed}
      renderHeader={(controls) =>
        headerSlot ? createPortal(controls, headerSlot) : null
      }
      workspaceHeight="calc(100dvh - var(--app-bottom-bar-height, 0px) - 30px)"
    />
  );
}

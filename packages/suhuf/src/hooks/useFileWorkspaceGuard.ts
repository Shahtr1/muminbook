import { useContext, useEffect, useRef } from 'react';
import { ModalContext } from '@muminbook/web/ui/modals/ModalContext';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { getFileWorkspace } from '../services/suhuf.service';

export function useFileWorkspaceGuard(
  suhufId: string,
  onNavigate?: (id: string, fileId: string, name: string) => void
) {
  const modal = useContext(ModalContext);
  const toast = useXToast();
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [suhufId]
  );
  return (file: { _id: string; name: string }, open: () => void) => {
    const token = ++request.current;
    if (!onNavigate) {
      open();
      return;
    }
    void getFileWorkspace(file._id)
      .then(async (owner) => {
        if (token !== request.current) return;
        if (!owner || owner.suhufId === suhufId) {
          open();
          return;
        }
        const message = `This file is open in ${owner.title}. Close its file tab there before adding it here.`;
        if (!modal) {
          toast.error({ message });
          return;
        }
        const accepted = await modal.confirm({
          title: 'File already open',
          body: message,
          yesLabel: 'Go to Suhuf',
        });
        if (accepted && token === request.current)
          onNavigate(owner.suhufId, file._id, file.name);
      })
      .catch((error) => {
        if (token === request.current) toast.error(error);
      });
  };
}

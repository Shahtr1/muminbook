import { useEffect, useRef } from 'react';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { getFileWorkspace } from '../services/suhuf.service';

export function useFileWorkspaceGuard(suhufId: string) {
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
    void getFileWorkspace(file._id)
      .then((owner) => {
        if (token !== request.current) return;
        if (!owner || owner.suhufId === suhufId) {
          open();
          return;
        }
        toast.error({
          message: 'This file is already open in another Suhuf.',
        });
      })
      .catch((error) => {
        if (token === request.current) toast.error(error);
      });
  };
}

import { bookPassageKey, type BookPassageAddress } from '@muminbook/core';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useRef } from 'react';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import { getPassageCitation } from '../suhuf.service';
import type { ConnectionSource } from '../types';

export function useFollowBookCitation() {
  const { openConnections, setConnectionReplacement } =
    useSuhufWorkspaceContext();
  const toast = useXToast();
  const pending = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => pending.current?.abort(), []);
  return async (address: BookPassageAddress) => {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    try {
      const current = await getPassageCitation(
        address.source,
        Number(address.passage),
        request.signal
      );
      if (request.signal.aborted) return;
      if (
        bookPassageKey(current.citation.address) !== bookPassageKey(address)
      ) {
        toast.error({
          message:
            'This citation needs attention. The source edition has changed.',
        });
        return;
      }
      const sources: ConnectionSource[] = [
        { kind: 'book', source: address.source, name: current.title },
      ];
      const position = {
        id: `ayah-${current.uuid}`,
        uuid: current.uuid,
        word: 0,
        offset: 0,
      };
      if (!openConnections(sources, position))
        setConnectionReplacement({ sources, position });
    } catch (error) {
      if (!request.signal.aborted)
        toast.error({
          message:
            error &&
            typeof error === 'object' &&
            'status' in error &&
            error.status === 404
              ? 'This citation needs attention. The passage is unavailable.'
              : 'Could not open the cited passage. Try again.',
        });
    }
  };
}

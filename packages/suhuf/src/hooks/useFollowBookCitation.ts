import {
  documentCitationKey,
  isDocumentAddress,
  documentLocationMatches,
  isQuranReferenceAddress,
  quranReferenceSource,
  type DocumentCitationAddress,
} from '@muminbook/core';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useRef } from 'react';
import {
  quranAyahUuid,
  useSuhufWorkspaceContext,
} from '../SuhufWorkspaceContext';
import { getPassageCitation } from '../suhuf.service';
import type { ConnectionSource, Direction } from '../types';
import { getDocument, getFileDetails } from '@muminbook/web/files/resources';

export function useFollowBookCitation() {
  const {
    openConnections,
    setConnectionReplacement,
    selectConnectionPassage,
    surahs,
    panels,
  } = useSuhufWorkspaceContext();
  const toast = useXToast();
  const pending = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => pending.current?.abort(), []);
  return async (
    address: DocumentCitationAddress,
    rect?: DOMRect,
    direction?: Direction
  ) => {
    pending.current?.abort();
    if (isDocumentAddress(address)) {
      const request = new AbortController();
      pending.current = request;
      try {
        const [document, file] = await Promise.all([
          getDocument(address.fileId, request.signal),
          getFileDetails(address.fileId, request.signal),
        ]);
        request.signal.throwIfAborted();
        if (
          address.location &&
          !documentLocationMatches(document.content, address.location)
        ) {
          toast.error({
            message:
              'This link needs attention. The Document location has changed. Choose the location again.',
          });
          return;
        }
        const sources: ConnectionSource[] = [
          {
            kind: 'file',
            source: address.fileId,
            name: file.path.split('/').at(-1) || 'Document',
          },
        ];
        const position = {
          id: address.location
            ? `block-${address.location.blockId}`
            : 'document',
          word: address.location?.offset,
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
              (error.status === 403 || error.status === 404)
                ? 'This link needs attention. The Document is unavailable.'
                : 'Could not open the linked Document. Try again.',
          });
      }
      return;
    }
    if (isQuranReferenceAddress(address)) {
      const uuid = quranAyahUuid(surahs, address.surah, address.ayah);
      if (!uuid || !rect) {
        toast.error({ message: 'Could not open the Quran reference.' });
        return;
      }
      selectConnectionPassage(
        quranReferenceSource,
        { uuid },
        direction ?? panels.find((panel) => panel.active)?.direction ?? 'left',
        undefined,
        rect
      );
      return;
    }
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
        documentCitationKey(current.citation.address) !==
        documentCitationKey(address)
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

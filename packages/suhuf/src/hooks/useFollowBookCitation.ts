import {
  documentCitationKey,
  isDocumentAddress,
  documentLocationMatches,
  isQuranReferenceAddress,
  quranAyahUuid,
  quranReferenceSource,
  type DocumentCitationAddress,
} from '@muminbook/core';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useRef } from 'react';
import { useSuhufWorkspaceContext } from '../workspace/hooks/useSuhufWorkspaceContext';
import { getPassageCitation } from '../services/suhuf.service';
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
    direction?: Direction,
    onRepair?: (message: string) => void
  ) => {
    pending.current?.abort();
    const needsRepair = (message: string) => {
      if (onRepair) onRepair(message);
      else
        toast.error({
          message: `${message} Open the reference in the Document editor to repair it.`,
        });
    };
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
          needsRepair('The linked Document location has changed.');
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
        if (!request.signal.aborted) {
          if (
            error &&
            typeof error === 'object' &&
            'status' in error &&
            (error.status === 403 || error.status === 404)
          )
            needsRepair('The linked Document is unavailable.');
          else
            toast.error({
              message: 'Could not open the linked Document. Try again.',
            });
        }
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
        request.signal,
        address.edition.startsWith('hadeethenc:ar:') ? 'ar' : undefined
      );
      if (request.signal.aborted) return;
      if (
        documentCitationKey(current.citation.address) !==
        documentCitationKey(address)
      ) {
        needsRepair('The cited source edition has changed.');
        return;
      }
      const sources: ConnectionSource[] = [
        { kind: 'book', source: address.source, name: current.title },
      ];
      const position = {
        id:
          address.kind === 'hadith'
            ? `hadith-${address.edition.startsWith('hadeethenc:ar:') ? 'ar' : 'en'}-${current.uuid}`
            : `ayah-${current.uuid}`,
        uuid: current.uuid,
        word: 0,
        offset: 0,
      };
      if (!openConnections(sources, position))
        setConnectionReplacement({ sources, position });
    } catch (error) {
      if (!request.signal.aborted) {
        if (
          error &&
          typeof error === 'object' &&
          'status' in error &&
          (error.status === 403 || error.status === 404)
        )
          needsRepair('The cited passage is unavailable.');
        else
          toast.error({
            message: 'Could not open the cited passage. Try again.',
          });
      }
    }
  };
}

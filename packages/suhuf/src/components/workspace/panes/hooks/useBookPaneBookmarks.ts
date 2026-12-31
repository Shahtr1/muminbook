import { type HadithLanguage, type QuranPassage } from '@muminbook/core';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  annotationQueryKey,
  createBookBookmark,
  deleteBookAnnotation,
  getSourceBookmarks,
} from '../../../../services/suhuf.service';

export function useBookPaneBookmarks(
  source: string,
  currentPassage: QuranPassage | undefined,
  editable: boolean,
  active: boolean
) {
  const bookmarkQuery = useQuery({
    queryKey: [...annotationQueryKey, 'bookmarks', source],
    queryFn: ({ signal }) => getSourceBookmarks(source, signal),
    enabled: editable,
  });
  const queryClient = useQueryClient();
  const toast = useXToast();
  const bookmarkLock = useRef(false);
  const [bookmarkPending, setBookmarkPending] = useState(false);
  const {
    data: bookmarkData,
    refetch: refetchBookmark,
    isPending,
  } = bookmarkQuery;
  const currentBookmark = bookmarkQuery.data?.items.find(
    (item) => item.type === 'bookmark' && item.uuid === currentPassage?.uuid
  );
  const toggleBookmark = useCallback(
    async (uuid = currentPassage?.uuid, language?: HadithLanguage) => {
      if (!source || !uuid || isPending || bookmarkLock.current) return;
      bookmarkLock.current = true;
      setBookmarkPending(true);
      try {
        const data =
          bookmarkData ?? (await refetchBookmark({ throwOnError: true })).data;
        const bookmark = data?.items.find(
          (item) => item.type === 'bookmark' && item.uuid === uuid
        );
        if (bookmark) await deleteBookAnnotation(bookmark._id);
        else if (language) await createBookBookmark(source, uuid, language);
        else await createBookBookmark(source, uuid);
        toast.success(bookmark ? 'Bookmark removed' : 'Bookmark added');
        await queryClient.invalidateQueries({ queryKey: annotationQueryKey });
      } catch {
        toast.error(new Error('Could not update this bookmark. Try again.'));
      } finally {
        bookmarkLock.current = false;
        setBookmarkPending(false);
      }
    },
    [
      bookmarkData,
      currentPassage,
      isPending,
      source,
      queryClient,
      refetchBookmark,
      toast,
    ]
  );
  useEffect(() => {
    if (!active || !editable) return;
    const bookmarkShortcut = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== 'b' ||
        event.defaultPrevented ||
        event.shiftKey ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.repeat
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"]'
        )
      )
        return;
      event.preventDefault();
      void toggleBookmark();
    };
    document.addEventListener('keydown', bookmarkShortcut);
    return () => document.removeEventListener('keydown', bookmarkShortcut);
  }, [active, editable, toggleBookmark]);
  return {
    bookmarkData,
    bookmarkPending,
    currentBookmark,
    isPending,
    toggleBookmark,
  };
}

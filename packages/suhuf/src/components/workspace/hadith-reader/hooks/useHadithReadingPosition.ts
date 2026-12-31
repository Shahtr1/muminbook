import { type HadithCollection, type HadithLanguage } from '@muminbook/core';
import type { UIEvent } from 'react';
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import { annotationHadithSection } from '../../../../bookAnnotationSelection';
import { highlightRange } from '../../hooks/useBookHighlights';
import type { HadithReaderProps } from '../hadithReaderTypes';

export function useHadithReadingPosition({
  entryId,
  activeSource,
  language,
  position,
  annotationTarget,
  preferPositionLanguage,
  onPositionChange,
  onSaveJumpSettings,
}: Pick<
  HadithReaderProps,
  | 'position'
  | 'annotationTarget'
  | 'preferPositionLanguage'
  | 'onPositionChange'
> & {
  entryId?: number;
  activeSource?: HadithCollection;
  language: HadithLanguage;
  onSaveJumpSettings: () => void;
}) {
  const pendingJumpLanguage = useRef(preferPositionLanguage);
  const viewport = useRef<HTMLDivElement>(null);
  const positionReady = useRef(false);
  const restore = useRef({
    entryId: undefined as number | undefined,
    offset: position?.offset ?? 0,
    annotation: annotationTarget,
  });

  useLayoutEffect(() => {
    if (entryId === undefined || !viewport.current) return;
    const scroller = viewport.current;
    positionReady.current = false;
    const previous = restore.current;
    // Reapplying the layout effect for the same entry must preserve the jump.
    if (previous.entryId !== undefined && previous.entryId !== entryId) {
      restore.current = { entryId, offset: 0, annotation: undefined };
    } else {
      previous.entryId = entryId;
    }
    const { offset, annotation: target } = restore.current;
    const restorePosition = () => {
      if (!scroller.clientHeight) return false;
      scroller.scrollTop = offset;
      if (target) {
        const parts = [
          ...scroller.querySelectorAll('[data-reading-text]'),
        ].filter((part) => annotationHadithSection(part) === target.section);
        const range = highlightRange(
          parts,
          target.selectedText,
          target.anchorOffset ?? target.textOffset
        );
        const rect = range?.getBoundingClientRect();
        if (rect?.height)
          scroller.scrollTop +=
            rect.top - scroller.getBoundingClientRect().top - 24;
      }
      positionReady.current = true;
      return true;
    };
    if (restorePosition()) return;
    // A Connections tab can mount before its panel is visible.
    const observer = new ResizeObserver(() => {
      if (restorePosition()) observer.disconnect();
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [entryId]);

  const saveJumpSettings = useEffectEvent(onSaveJumpSettings);

  useEffect(() => {
    if (entryId !== undefined && activeSource && positionReady.current) {
      onPositionChange({
        id: `hadith-${language}-${entryId}`,
        uuid: entryId,
        offset: viewport.current?.scrollTop ?? 0,
      });
      if (pendingJumpLanguage.current) {
        pendingJumpLanguage.current = false;
        saveJumpSettings();
      }
    }
  }, [entryId, language, activeSource, onPositionChange]);

  function saveScrollPosition(event: UIEvent<HTMLDivElement>) {
    if (
      entryId === undefined ||
      !activeSource ||
      !positionReady.current ||
      event.currentTarget.clientHeight <= 0
    )
      return;
    onPositionChange({
      id: `hadith-${language}-${entryId}`,
      uuid: entryId,
      offset: event.currentTarget.scrollTop,
    });
  }

  return { viewport, saveScrollPosition };
}

import { READING_TEXT_SCALE } from '@muminbook/core';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { useSuhufWorkspaceContext } from '../workspace/hooks/useSuhufWorkspaceContext';
import { readingFileKey } from '../workspace/workspaceTabs';
import { useQuranReadingPreferences } from './useQuranReadingPreferences';

export const connectionsDefaultTextScale = 70;

export function useReadingTextScale(
  source?: string,
  area: 'main' | 'connections' = 'main'
) {
  const { readingFiles, updateReadingFile } = useSuhufWorkspaceContext();
  const { books } = useBooks();
  const book = books.find(({ uuid }) => uuid === source);
  const language =
    book?.sourceMetadata?.language === 'ar' || source === 'indopak'
      ? 'ar'
      : 'en';
  const preferences = useQuranReadingPreferences();
  const defaultScale =
    area === 'connections'
      ? connectionsDefaultTextScale
      : READING_TEXT_SCALE.default;
  const sharedScale =
    (area === 'connections'
      ? preferences.connectionTextScale
      : preferences.readingTextScale)?.[language] ?? defaultScale;
  const savedScale = source
    ? readingFiles[readingFileKey(source, area)]?.textScale
    : undefined;
  const textScale = savedScale ?? sharedScale;
  const onTextScaleChange =
    source && (savedScale !== undefined || !preferences.preferencesPending)
      ? (change: number) =>
          updateReadingFile(
            source,
            (settings) => ({
              textScale: Math.min(
                READING_TEXT_SCALE.max,
                Math.max(
                  READING_TEXT_SCALE.min,
                  (settings.textScale ?? sharedScale) + change
                )
              ),
            }),
            area
          )
      : undefined;
  return { textScale, onTextScaleChange };
}

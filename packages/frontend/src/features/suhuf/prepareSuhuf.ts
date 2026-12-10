import type { QueryClient } from '@tanstack/react-query';
import {
  getReadingPanelParams,
  readingPagesOptions,
} from '@/features/reading/api/readingPagesOptions';
import { juzOptions } from '@/features/reading/hooks/useJuz';
import { quranStructureOptions } from '@/features/reading/hooks/useQuranStructure';
import { readingsOptions } from '@/features/reading/hooks/useReadings';
import { surahsOptions } from '@/features/reading/hooks/useSurahs';
import { suhufOptions } from './hooks/useSuhuf';

/** Load the workspace and the initial content in its visible panels. */
export async function prepareSuhuf(queryClient: QueryClient, id: string) {
  const visiblePanels = queryClient
    .ensureQueryData(suhufOptions(id))
    .then(({ config }) => {
      const panelCount = config?.layout?.isSplit ? 2 : 1;
      return Promise.all(
        config?.panels?.slice(0, panelCount).map((panel) => {
          if (panel.fileType === 'user')
            return import('./components/panels/EditorViewPanel');
          if (panel.fileType !== 'reading') return;

          const params = getReadingPanelParams(panel.source, panel.division);
          if (params)
            return queryClient.ensureInfiniteQueryData(
              readingPagesOptions(params)
            );
        }) ?? []
      );
    });

  await Promise.all([
    visiblePanels,
    queryClient.ensureQueryData(readingsOptions),
    queryClient.ensureQueryData(quranStructureOptions),
    queryClient.ensureQueryData(surahsOptions),
    queryClient.ensureQueryData(juzOptions),
  ]);
}

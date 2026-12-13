import type { QueryClient } from '@tanstack/react-query';
import { QuranDivisionType } from '@muminbook/core';
import {
  getReadingPanelParams,
  readingPagesOptions,
} from '@muminbook/web/reading/api/readingPagesOptions';
import { juzOptions } from '@muminbook/web/reading/hooks/useJuz';
import { quranStructureOptions } from '@muminbook/web/reading/hooks/useQuranStructure';
import { bookCatalogOptions } from '@muminbook/web/reading/hooks/useBooks';
import { surahsOptions } from '@muminbook/web/reading/hooks/useSurahs';
import { suhufOptions } from './hooks/useSuhuf';
import { getWorkspacePanels } from './workspaceTabs';
import {
  findSavedPosition,
  legacyPanePositions,
  panelPositionIdentity,
} from './workspacePositionKey';

/** Load the workspace and the initial content in its visible panels. */
export async function prepareSuhuf(queryClient: QueryClient, id: string) {
  const structure = queryClient.ensureQueryData(quranStructureOptions);
  const visiblePanels = queryClient
    .ensureQueryData(suhufOptions(id))
    .then(({ config }) => {
      const panelCount = config?.layout?.isSplit ? 2 : 1;
      return Promise.all(
        getWorkspacePanels(config)
          .slice(0, panelCount)
          .map(async (panel) => {
            if (panel.fileType === 'user')
              return import('./components/panels/EditorViewPanel');
            if (panel.fileType !== 'reading') return;

            const params = getReadingPanelParams(
              panel.source,
              panel.division,
              panel.division?.divisionType === QuranDivisionType.Ruku
                ? await structure
                : undefined
            );
            if (params) {
              const identity = panelPositionIdentity(panel);
              return queryClient.ensureInfiniteQueryData(
                readingPagesOptions({
                  ...params,
                  resumeUuid: findSavedPosition(
                    config?.positions,
                    identity,
                    legacyPanePositions(panel.direction, identity)
                  )?.uuid,
                })
              );
            }
          })
      );
    });

  await Promise.all([
    visiblePanels,
    queryClient.ensureQueryData(bookCatalogOptions),
    structure,
    queryClient.ensureQueryData(surahsOptions),
    queryClient.ensureQueryData(juzOptions),
  ]);
}

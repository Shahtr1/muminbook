import { InfiniteQueryObserver, type QueryClient } from '@tanstack/react-query';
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
  void queryClient.prefetchQuery(bookCatalogOptions);
  const navigation = Promise.all([
    queryClient.prefetchQuery(quranStructureOptions),
    queryClient.prefetchQuery(surahsOptions),
    queryClient.prefetchQuery(juzOptions),
  ]);
  const { config } = await queryClient.ensureQueryData(suhufOptions(id));
  const panelCount = config?.layout?.isSplit ? 2 : 1;

  await Promise.all(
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
            ? await queryClient.ensureQueryData(quranStructureOptions)
            : undefined
        );
        if (!params) return navigation;

        const identity = panelPositionIdentity(panel);
        const options = readingPagesOptions({
          ...params,
          resumeUuid: findSavedPosition(
            config?.positions,
            identity,
            legacyPanePositions(panel.direction, identity)
          )?.uuid,
        });
        // Keep the shared first-page request alive through the reader's initial mount.
        const observer = new InfiniteQueryObserver(queryClient, options);
        const unsubscribe = observer.subscribe(() => {});
        try {
          await Promise.all([
            navigation,
            queryClient.ensureInfiniteQueryData(options),
          ]);
        } finally {
          unsubscribe();
        }
      })
  );
}

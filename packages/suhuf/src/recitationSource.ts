import type { SuhufPanel } from './types';

export const recitableQuranSource = 'uthmani';

export function hasOpenRecitationSource(
  panels: SuhufPanel[],
  workspaceId: string,
  origin?: string
) {
  return panels.some(({ tabs }) =>
    tabs?.some(
      (tab) =>
        tab.fileType === 'reading' && origin === `${workspaceId}:${tab.id}`
    )
  );
}

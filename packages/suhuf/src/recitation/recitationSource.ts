import type { SuhufPanel } from '../types';

export const recitableQuranSource = 'indopak';

export function hasRecitableQuranTab(panels: SuhufPanel[]) {
  return panels.some(({ tabs }) =>
    tabs?.some(
      ({ fileType, source }) =>
        fileType === 'reading' && source === recitableQuranSource
    )
  );
}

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

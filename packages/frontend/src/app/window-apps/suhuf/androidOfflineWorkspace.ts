import type { OfflineBookSettings } from '@muminbook/suhuf';
import { queryOptions } from '@tanstack/react-query';
import {
  readAndroidReadingData,
  writeAndroidReadingData,
} from '../../platform/android/androidReadingDatabase';
import type { OfflineBookSource } from './androidOfflineBooks';

const workspaceKey = 'workspace:offline-library';

export interface OfflineWorkspace {
  tabs: OfflineBookSource[];
  selected?: OfflineBookSource;
  settings: Partial<Record<OfflineBookSource, OfflineBookSettings>>;
}

export const offlineWorkspaceQuery = queryOptions({
  queryKey: ['android-offline-workspace'],
  queryFn: async (): Promise<OfflineWorkspace> =>
    (await readAndroidReadingData<OfflineWorkspace>(workspaceKey)) ?? {
      tabs: ['indopak', 'sahih'],
      selected: 'indopak',
      settings: {},
    },
  networkMode: 'always',
  staleTime: Infinity,
});

export const writeOfflineWorkspace = (workspace: OfflineWorkspace) =>
  writeAndroidReadingData(workspaceKey, workspace);

export function closeOfflineTab(
  workspace: OfflineWorkspace,
  source: OfflineBookSource
): OfflineWorkspace {
  const tabs = workspace.tabs.filter((tab) => tab !== source);
  return {
    ...workspace,
    tabs,
    selected: workspace.selected === source ? tabs[0] : workspace.selected,
  };
}

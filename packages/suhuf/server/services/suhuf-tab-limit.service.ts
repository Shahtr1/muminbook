import { maxSuhufFileTabs, suhufFileTabLimitMessage } from '@muminbook/core';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';

type StoredTabs = {
  panels?: readonly {
    direction: Direction;
    fileType: FileType;
    source?: string;
    tabs?: readonly { id: string }[];
  }[];
  layout?: { fileTabs?: readonly { id: string }[] };
};

function workspaceTabIds(config: StoredTabs) {
  return [Direction.Left, Direction.Right].flatMap((direction) => {
    const panel = config.panels?.find((item) => item.direction === direction);
    if (panel?.tabs) return panel.tabs.map(({ id }) => id);
    const tabs =
      direction === Direction.Left
        ? (config.layout?.fileTabs ?? []).map(({ id }) => `file:${id}`)
        : [];
    if (panel?.fileType === FileType.User) tabs.push('editor');
    if (panel?.fileType === FileType.Reading && panel.source)
      tabs.push(`book:${panel.source}`);
    return tabs;
  });
}

export async function guardWorkspaceTabUpdate(
  id: string,
  userId: PrimaryId,
  patch: StoredTabs
) {
  const workspace = await SuhufModel.findOne({ _id: { $eq: id }, userId })
    .select('config.panels config.layout.fileTabs')
    .lean();
  appAssert(workspace, NOT_FOUND, 'Suhuf not found');
  const current = workspace.config ?? {};
  const currentTabs = workspaceTabIds(current);
  const nextTabs = workspaceTabIds({
    panels: patch.panels ?? current.panels,
    layout: { ...current.layout, ...patch.layout },
  });
  appAssert(
    nextTabs.length <= maxSuhufFileTabs ||
      (nextTabs.length <= currentTabs.length &&
        nextTabs.every((id) => currentTabs.includes(id))),
    CONFLICT,
    suhufFileTabLimitMessage
  );
  // A concurrent tab edit must not invalidate the counts checked above.
  return {
    'config.panels': current.panels
      ? { $eq: current.panels }
      : { $exists: false },
    'config.layout.fileTabs': current.layout?.fileTabs
      ? { $eq: current.layout.fileTabs }
      : { $exists: false },
  };
}

import { maxSuhufFileTabs, suhufFileTabLimitMessage } from '@muminbook/core';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import Direction from '../direction.js';
import SuhufModel from '../models/suhuf.model.js';

type StoredTabs = {
  panels?: readonly {
    direction: Direction;
    tabs?: readonly { id: string }[];
  }[];
};

function workspaceTabIds(config: StoredTabs) {
  return [Direction.Left, Direction.Right].flatMap((direction) => {
    const panel = config.panels?.find((item) => item.direction === direction);
    return panel?.tabs?.map(({ id }) => id) ?? [];
  });
}

export async function guardWorkspaceTabUpdate(
  id: string,
  userId: PrimaryId,
  patch: StoredTabs
) {
  const workspace = await SuhufModel.findOne({ _id: { $eq: id }, userId })
    .select('config.panels')
    .lean();
  appAssert(workspace, NOT_FOUND, 'Suhuf not found');
  const current = workspace.config ?? {};
  const currentTabs = workspaceTabIds(current);
  const nextTabs = workspaceTabIds({
    panels: patch.panels ?? current.panels,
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
  };
}

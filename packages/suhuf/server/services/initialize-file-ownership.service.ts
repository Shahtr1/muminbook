import { CONFLICT } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import SuhufModel from '../models/suhuf.model.js';
import { workspaceFileIds } from './file-ownership.service.js';
import { removeWorkspaceFiles } from './workspace-files.service.js';

/** Backfill claims before serving requests. Preserve an existing claim, otherwise
 * keep the oldest saved workspace. Extra tabs close; Explorer files stay intact. */
export async function initializeFileOwnership() {
  await SuhufModel.createIndexes();
  const workspaces = SuhufModel.find({ ownershipVersion: { $exists: false } })
    .sort({ createdAt: 1, _id: 1 })
    .cursor();
  for await (const workspace of workspaces) {
    const current = workspace.config ?? { panels: [] };
    const ids = workspaceFileIds(current);
    const owners = ids.length
      ? await SuhufModel.find({
          _id: { $ne: workspace._id },
          userId: { $eq: workspace.userId },
          fileIds: { $in: ids },
        })
          .select('fileIds')
          .lean()
      : [];
    const duplicates = new Set(
      owners.flatMap(({ fileIds }) => fileIds.filter((id) => ids.includes(id)))
    );
    const config = duplicates.size
      ? {
          ...removeWorkspaceFiles(current, duplicates),
          ...(current.positions !== undefined && {
            positions: current.positions,
          }),
          ...(current.connectionTargets !== undefined && {
            connectionTargets: current.connectionTargets,
          }),
        }
      : current;
    const result = await SuhufModel.updateOne(
      {
        _id: { $eq: workspace._id },
        userId: { $eq: workspace.userId },
        config: { $eq: workspace.config },
      },
      {
        $set: {
          config,
          fileIds: workspaceFileIds(config),
          ownershipVersion: 1,
        },
        ...(duplicates.size && { $inc: { tabsRevision: 1 } }),
      },
      { timestamps: false }
    );
    appAssert(
      result.matchedCount,
      CONFLICT,
      'A Suhuf changed during file ownership initialization. Restart to retry.'
    );
  }
}

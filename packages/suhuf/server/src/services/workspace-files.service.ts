import { CONFLICT } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import FileType from '../fileType.js';
import SuhufModel, { type SuhufDocument } from '../models/suhuf.model.js';
import { workspaceFileIds } from './file-ownership.service.js';

export type GetOwnedFileStates = (
  userId: PrimaryId,
  fileIds: readonly string[]
) => Promise<ReadonlyMap<string, boolean>>;

type Config = SuhufDocument['config'];

function fileIdFromPosition(key: string) {
  try {
    const identity: unknown = JSON.parse(
      Buffer.from(key, 'hex').toString('utf8')
    );
    if (!Array.isArray(identity)) return;
    const [kind, next, connectionFileId] = identity;
    const id =
      kind === 'file'
        ? next
        : kind === 'connections' && next === 'file'
          ? connectionFileId
          : undefined;
    return typeof id === 'string' ? id : undefined;
  } catch {
    return undefined;
  }
}

function savedFileIds(config: Config) {
  const ids = new Set<string>();
  for (const panel of config.panels ?? []) {
    for (const tab of panel.tabs ?? []) {
      if (tab.fileType === FileType.User && tab.source) ids.add(tab.source);
    }
  }
  for (const key of [
    ...Object.keys(config.positions ?? {}),
    ...Object.keys(config.connectionTargets ?? {}),
  ]) {
    const id = fileIdFromPosition(key);
    if (id) ids.add(id);
  }
  return ids;
}

export function removeWorkspaceFiles(
  config: Config,
  fileIds: ReadonlySet<string>
): Config {
  const removed = (id?: string | null) =>
    Boolean(id && (fileIds.has(id) || fileIds.has(id.toLowerCase())));
  const panels = config.panels?.map((panel) => {
    const tabs = panel.tabs?.filter(
      (tab) => tab.fileType !== FileType.User || !removed(tab.source)
    );
    const activeWasRemoved = panel.tabs?.some(
      (tab) => tab.id === panel.activeTabId && !tabs?.includes(tab)
    );
    if (!activeWasRemoved) return { ...panel, ...(tabs && { tabs }) };

    const active =
      panel.activeTabId === null
        ? undefined
        : (tabs?.find((tab) => tab.id === panel.activeTabId) ?? tabs?.[0]);
    const { source, division, divisionFilter, ...rest } = panel;
    return {
      ...rest,
      fileType: active?.fileType ?? FileType.None,
      ...(tabs && { tabs, activeTabId: active?.id ?? null }),
      ...(active?.source !== undefined && { source: active.source }),
      ...(active?.division !== undefined && { division: active.division }),
      ...(active?.divisionFilter !== undefined && {
        divisionFilter: active.divisionFilter,
      }),
    };
  });
  const positions = config.positions;
  const connectionTargets = config.connectionTargets;
  return {
    ...config,
    ...(panels && { panels }),
    ...(positions && {
      positions: Object.fromEntries(
        Object.entries(positions).filter(
          ([key]) => !removed(fileIdFromPosition(key))
        )
      ),
    }),
    ...(connectionTargets && {
      connectionTargets: Object.fromEntries(
        Object.entries(connectionTargets).filter(
          ([key]) => !removed(fileIdFromPosition(key))
        )
      ),
    }),
  };
}

async function updateWorkspaceFiles(
  workspace: SuhufDocument,
  findRemovedFiles: (config: Config) => Promise<ReadonlySet<string>>
) {
  let current: SuhufDocument | null = workspace;
  for (let attempt = 0; current && attempt < 5; attempt++) {
    const config = current.config;
    if (!config) return current;
    const removed = await findRemovedFiles(config);
    if (!removed.size) return current;
    const owner: { _id: PrimaryId; userId: PrimaryId } = {
      _id: current._id,
      userId: current.userId,
    };
    const nextConfig = removeWorkspaceFiles(config, removed);
    const updated = await SuhufModel.findOneAndUpdate(
      { ...owner, config: { $eq: config } },
      {
        $set: { config: nextConfig, fileIds: workspaceFileIds(nextConfig) },
        $inc: { tabsRevision: 1 },
      },
      { returnDocument: 'after' }
    );
    if (updated) return updated;
    current = await SuhufModel.findOne(owner);
  }
  appAssert(
    !current,
    CONFLICT,
    'Suhuf changed. Reload the workspace and try again.'
  );
  return current;
}

export async function detachDeletedFiles(
  userId: PrimaryId,
  fileIds: readonly string[]
) {
  if (!fileIds.length) return;
  const deletedFiles = new Set(fileIds.map((id) => id.toLowerCase()));
  const workspaces = SuhufModel.find({ userId: { $eq: userId } }).cursor();
  for await (const workspace of workspaces) {
    await updateWorkspaceFiles(
      workspace,
      async (config) =>
        new Set(
          [...savedFileIds(config)].filter((id) =>
            deletedFiles.has(id.toLowerCase())
          )
        )
    );
  }
  await SuhufModel.updateMany(
    { userId: { $eq: userId }, studyFileIds: { $in: [...deletedFiles] } },
    { $pull: { studyFileIds: { $in: [...deletedFiles] } } }
  );
}

export async function resolveWorkspaceFiles(
  workspace: SuhufDocument,
  getFileStates: GetOwnedFileStates
) {
  let unavailableFileIds: string[] = [];
  const current = await updateWorkspaceFiles(workspace, async (config) => {
    const fileIds = [...savedFileIds(config)];
    if (!fileIds.length) {
      unavailableFileIds = [];
      return new Set();
    }
    const states = await getFileStates(workspace.userId, fileIds);
    unavailableFileIds = fileIds.filter((id) => states.get(id) === true);
    return new Set(fileIds.filter((id) => !states.has(id)));
  });
  return current && { ...current.toObject(), unavailableFileIds };
}

import catchErrors from '@muminbook/server/utils/catchErrors';
import { getUserId } from '@muminbook/server/requestOwner';
import { OK } from '@muminbook/server/constants/http';
import { openSourceSchema } from '../schemas/suhuf.schema.js';
import { openSource } from '../services/open-source.service.js';
import {
  findFileWorkspace,
  findBookWorkspaces,
} from '../services/file-ownership.service.js';
import type { CreateSuhufWindow } from '../services/create-suhuf.service.js';
import type { GetOwnedFileStates } from '../services/workspace-files.service.js';
import type { HasSuhufWindow } from '../services/opening-workspace.service.js';

export const createGetBookWorkspacesHandler = (hasWindow?: HasSuhufWindow) =>
  catchErrors(async (req, res) => {
    const { source } = openSourceSchema.parse({
      kind: 'book',
      source: req.params.source,
    });
    const userId = await getUserId(req);
    const workspaces = await findBookWorkspaces(userId, source);
    const available = await Promise.all(
      workspaces.map(async ({ _id, title }) =>
        !hasWindow || (await hasWindow(userId, _id))
          ? { id: String(_id), title }
          : null
      )
    );
    return res
      .set('Cache-Control', 'private, no-store')
      .status(OK)
      .json(available.filter((item) => item !== null));
  });

export const createOpenSourceHandler = (
  createWindow: CreateSuhufWindow,
  getFileStates: GetOwnedFileStates,
  hasWindow?: HasSuhufWindow
) =>
  catchErrors(async (req, res) => {
    const source = openSourceSchema.parse(req.body);
    const result = await openSource(
      await getUserId(req),
      source,
      createWindow,
      getFileStates,
      hasWindow
    );
    return res.status(OK).json(result);
  });

export const getFileWorkspaceHandler = catchErrors(async (req, res) => {
  const { source } = openSourceSchema.parse({
    kind: 'file',
    source: req.params.fileId,
  });
  const owner = await findFileWorkspace(await getUserId(req), source);
  return res
    .set('Cache-Control', 'private, no-store')
    .status(OK)
    .json(owner ? { suhufId: String(owner._id), title: owner.title } : null);
});

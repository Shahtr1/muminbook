import catchErrors from '@muminbook/server/utils/catchErrors';
import { CREATED, NOT_FOUND, OK } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import ResourceType from '../resourceType.js';
import {
  copyResource,
  createResource,
  CreateResourceParams,
  deleteResource,
  getFileDetails,
  getResourceChildren,
  getTrashedResources,
  moveResource,
  moveToTrashResource,
  permanentlyDeleteTrashedResources,
  renameResource,
  restoreAllResources,
  restoreResource,
  searchPersonalResources,
} from '../services/index.js';
import mongoose from 'mongoose';
import {
  getUserId,
  type AccountStorageWrite,
} from '@muminbook/server/requestOwner';
import { checkResourceCapacity } from '../services/resource-capacity.service.js';
import { isMyFilesEmpty } from '../services/isMyFilesEmpty-resource.service.js';
import {
  getOverview,
  togglePinResource,
  updateAccessedAt,
} from '../services/overview.service.js';
import { isTrashEmpty } from '../services/trash/isTrashEmpty-resource.service.js';
import {
  dstPathSchema,
  folderQueryPath,
  renameResourceSchema,
  resourceIdSchema,
  resourceSchema,
  resourceSearchSchema,
} from '../schemas/resource.schema.js';
import type { OnFilesDeleted } from '../services/delete-resource.service.js';

export const getResourceHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const folderPath = folderQueryPath.parse(req.query.path);

  const children = await getResourceChildren(folderPath, userId);

  return res.status(OK).json(children);
});

export const searchPersonalResourcesHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);
  const query = resourceSearchSchema.parse(req.query.q);
  return res.status(OK).json(await searchPersonalResources(query, userId));
});

export const getFileDetailsHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);
  const id = req.params.id;
  appAssert(
    typeof id === 'string' && mongoose.isObjectIdOrHexString(id),
    NOT_FOUND,
    'File not found'
  );
  return res
    .status(OK)
    .json(await getFileDetails(new mongoose.Types.ObjectId(id), userId));
});

export const createResourceWriteHandler = (
  withStorageWrite?: AccountStorageWrite
) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);

    const parsed = resourceSchema.parse(req.body);

    const resourceInput = {
      ...parsed,
      type: parsed.type as ResourceType,
    } as CreateResourceParams;

    const response = withStorageWrite
      ? await withStorageWrite(userId, () =>
          createResource(resourceInput, userId, checkResourceCapacity(userId))
        )
      : await createResource(resourceInput, userId);

    return res.status(CREATED).json(response);
  });
export const createResourceHandler = createResourceWriteHandler();

export const createDeleteResourceHandler = (onFilesDeleted?: OnFilesDeleted) =>
  catchErrors(async (req, res) => {
    const id = req.params.id;
    appAssert(
      typeof id === 'string' && mongoose.isObjectIdOrHexString(id),
      NOT_FOUND,
      'Resource not found'
    );
    const resourceId = new mongoose.Types.ObjectId(id);
    const userId = await getUserId(req);
    await deleteResource(resourceId, userId, onFilesDeleted);
    return res.status(OK).json({ message: 'Deleted successfully' });
  });

export const moveToTrashResourceHandler = catchErrors(async (req, res) => {
  const id = resourceIdSchema.parse(req.params.id);

  const resourceId = new mongoose.Types.ObjectId(id);

  const userId = await getUserId(req);

  await moveToTrashResource(resourceId, userId);

  return res.status(OK).json({ message: 'Moved to trash successfully' });
});

export const restoreResourceHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const id = resourceIdSchema.parse(req.params.id);

  const resourceId = new mongoose.Types.ObjectId(id);
  const { message } = await restoreResource(resourceId, userId);

  return res.status(OK).json({ message });
});

export const restoreAllResourceHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const { message } = await restoreAllResources(userId);
  return res.status(OK).json({ message });
});

export const getTrashedResourcesHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const trashed = await getTrashedResources(userId);

  return res.status(OK).json(trashed);
});

export const createEmptyTrashHandler = (onFilesDeleted?: OnFilesDeleted) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);

    await permanentlyDeleteTrashedResources(userId, onFilesDeleted);

    return res.status(OK).json({ message: 'Trash emptied successfully' });
  });

export const renameResourceHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const id = resourceIdSchema.parse(req.params.id);

  const resourceId = new mongoose.Types.ObjectId(id);

  const { name } = renameResourceSchema.parse(req.body);
  const response = await renameResource(resourceId, name, userId);

  return res.status(OK).json(response);
});

export const moveResourceHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const id = resourceIdSchema.parse(req.params.id);

  const resourceId = new mongoose.Types.ObjectId(id);
  const { destinationPath } = dstPathSchema.parse(req.body);

  const result = await moveResource(resourceId, destinationPath, userId);
  return res.status(OK).json(result);
});

export const createCopyResourceHandler = (
  withStorageWrite?: AccountStorageWrite
) =>
  catchErrors(async (req, res) => {
    const userId = await getUserId(req);

    const id = resourceIdSchema.parse(req.params.id);

    const resourceId = new mongoose.Types.ObjectId(id);
    const { destinationPath } = dstPathSchema.parse(req.body);

    const result = withStorageWrite
      ? await withStorageWrite(userId, () =>
          copyResource(
            resourceId,
            destinationPath,
            userId,
            checkResourceCapacity(userId)
          )
        )
      : await copyResource(resourceId, destinationPath, userId);

    return res.status(OK).json(result);
  });
export const copyResourceHandler = createCopyResourceHandler();

export const isMyFilesEmptyHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const { empty } = await isMyFilesEmpty(userId);

  return res.status(OK).json(empty);
});

export const getOverviewHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const overview = await getOverview(userId);

  return res.status(OK).json(overview);
});

export const togglePinResourceHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);
  const id = resourceIdSchema.parse(req.params.id);

  const result = await togglePinResource(userId, id);
  return res.status(OK).json(result);
});

export const updateAccessedAtHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);
  const id = resourceIdSchema.parse(req.params.id);

  const result = await updateAccessedAt(userId, id);

  return res.status(OK).json(result);
});

export const isTrashEmptyHandler = catchErrors(async (req, res) => {
  const userId = await getUserId(req);

  const { empty } = await isTrashEmpty(userId);

  return res.status(OK).json(empty);
});

import { Router } from 'express';
import type { AccountStorageWrite } from '@muminbook/server/requestOwner';
import {
  getDocumentHandler,
  getDocumentBacklinksHandler,
  createSaveDocumentHandler,
} from '../controllers/document.controller.js';
import {
  createCopyResourceHandler,
  createResourceWriteHandler,
  createDeleteResourceHandler,
  createEmptyTrashHandler,
  getFileDetailsHandler,
  getOverviewHandler,
  getResourceHandler,
  getTrashedResourcesHandler,
  isMyFilesEmptyHandler,
  isTrashEmptyHandler,
  moveResourceHandler,
  moveToTrashResourceHandler,
  renameResourceHandler,
  restoreAllResourceHandler,
  restoreResourceHandler,
  searchPersonalResourcesHandler,
  togglePinResourceHandler,
  updateAccessedAtHandler,
} from '../controllers/resource.controller.js';

import type { OnFilesDeleted } from '../services/delete-resource.service.js';
import type { VerifyBookPassage } from '../services/document.service.js';

export function createResourceRouter(
  onFilesDeleted: OnFilesDeleted,
  verifyPassage: VerifyBookPassage | undefined,
  withStorageWrite: AccountStorageWrite
) {
  const resourceRoutes = Router();

  // prefix resources
  resourceRoutes.get('/', getResourceHandler);
  resourceRoutes.get('/search', searchPersonalResourcesHandler);
  resourceRoutes.post('/', createResourceWriteHandler(withStorageWrite));

  resourceRoutes.get('/trash', getTrashedResourcesHandler);
  resourceRoutes.delete('/trash', createEmptyTrashHandler(onFilesDeleted));

  resourceRoutes.delete('/:id', createDeleteResourceHandler(onFilesDeleted));
  resourceRoutes.patch('/:id/trash', moveToTrashResourceHandler);
  resourceRoutes.patch('/:id/restore', restoreResourceHandler);
  resourceRoutes.patch('/restore', restoreAllResourceHandler);
  resourceRoutes.patch('/:id/rename', renameResourceHandler);
  resourceRoutes.patch('/:id/move', moveResourceHandler);
  resourceRoutes.post('/:id/copy', createCopyResourceHandler(withStorageWrite));
  resourceRoutes.get('/is-my-files-empty', isMyFilesEmptyHandler);
  resourceRoutes.get('/overview', getOverviewHandler);
  resourceRoutes.patch('/:id/toggle-pin', togglePinResourceHandler);
  resourceRoutes.patch('/:id/access', updateAccessedAtHandler);
  resourceRoutes.get('/is-trash-empty', isTrashEmptyHandler);
  resourceRoutes.get('/:id/content', getDocumentHandler);
  resourceRoutes.get('/:id/backlinks', getDocumentBacklinksHandler);
  resourceRoutes.patch(
    '/:id/content',
    createSaveDocumentHandler(verifyPassage, withStorageWrite)
  );
  resourceRoutes.get('/:id', getFileDetailsHandler);

  return resourceRoutes;
}

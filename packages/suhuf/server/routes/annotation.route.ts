import { Router } from 'express';
import type { AccountStorageWrite } from '@muminbook/server/requestOwner';
import {
  createAnnotationHandler,
  deleteAnnotationHandler,
  listAnnotationsHandler,
  updateAnnotationHandler,
  createBookmarkHandler,
  type ResolveAnnotationPassage,
} from '../controllers/annotation.controller.js';

export function createAnnotationRouter(
  resolvePassage: ResolveAnnotationPassage,
  withStorageWrite: AccountStorageWrite
) {
  const router = Router();
  router.get('/', listAnnotationsHandler(resolvePassage));
  router.post('/bookmarks', createBookmarkHandler(resolvePassage));
  router.post('/', createAnnotationHandler(resolvePassage, withStorageWrite));
  router.patch('/:id', updateAnnotationHandler);
  router.delete('/:id', deleteAnnotationHandler);
  return router;
}

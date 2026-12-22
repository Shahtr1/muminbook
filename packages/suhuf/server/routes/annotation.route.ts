import { Router } from 'express';
import {
  createAnnotationHandler,
  deleteAnnotationHandler,
  listAnnotationsHandler,
  updateAnnotationHandler,
  type ResolveAnnotationPassage,
} from '../controllers/annotation.controller.js';

export function createAnnotationRouter(
  resolvePassage: ResolveAnnotationPassage
) {
  const router = Router();
  router.get('/', listAnnotationsHandler(resolvePassage));
  router.post('/', createAnnotationHandler(resolvePassage));
  router.patch('/:id', updateAnnotationHandler);
  router.delete('/:id', deleteAnnotationHandler);
  return router;
}

export { default as resourceRoutes } from './routes/resource.route.js';
export {
  createRootFolder,
  ensureRootFolder,
} from './services/root-folder.service.js';
export { startTrashCleanup } from './trashCleanupJob.js';

import { Router } from 'express';
import { deleteWindowHandler, getWindowsHandler } from './window.controller.js';

const windowRoute = Router();

// prefix windows
windowRoute.get('/', getWindowsHandler);
windowRoute.delete('/:id', deleteWindowHandler);

export default windowRoute;

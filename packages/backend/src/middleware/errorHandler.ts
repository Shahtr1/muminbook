import { NextFunction, Request, Response } from 'express';
import {
  BAD_REQUEST,
  INTERNAL_SERVER_ERROR,
} from '@muminbook/server/constants/http';
import { z } from 'zod';
import AppError from '@muminbook/server/utils/AppError';
import { clearAuthCookies, REFRESH_PATH } from '../features/auth/cookies.js';
import { log } from '../utils/log.js';

function handleZodError(res: Response, error: z.ZodError) {
  const errors = error.issues.map((err) => ({
    path: err.path.join('.'),
    message: err.message,
  }));

  res.status(BAD_REQUEST).json({
    message: errors[0]?.message ?? 'Check the information you entered.',
    errors,
  });
}

const handleAppError = (res: Response, error: AppError) => {
  res.status(error.statusCode).json({
    message: error.message,
    errorCode: error.errorCode,
  });
};

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const type = 'type' in error ? error.type : undefined;
  if (type === 'entity.too.large' || type === 'parameters.too.many') {
    res.status(413).json({ message: 'This request is too large.' });
    return;
  }
  if (
    type === 'entity.parse.failed' ||
    type === 'querystring.parse.rangeError'
  ) {
    res
      .status(BAD_REQUEST)
      .json({ message: 'This request has an invalid format.' });
    return;
  }
  const section = req.path?.split('/')[1];
  if (section === 'admin' || section === 'auth' || section === 'user') {
    if (!(error instanceof z.ZodError) && !(error instanceof AppError)) {
      log.error(`Account request failed in /${section}`);
    }
  } else if (
    section === 'resources' ||
    section === 'suhuf' ||
    section === 'windows'
  ) {
    if (!(error instanceof z.ZodError) && !(error instanceof AppError))
      log.error(`${req.method} request failed in /${section}: ${error.name}`);
  } else {
    log.error(`PATH ${req.path}`, error);
  }

  if (req.path === REFRESH_PATH) {
    clearAuthCookies(res);
  }

  if (error instanceof z.ZodError) {
    return handleZodError(res, error);
  }

  if (error instanceof AppError) {
    return handleAppError(res, error);
  }

  res.status(INTERNAL_SERVER_ERROR).send('Internal Server Error');
};

export default errorHandler;

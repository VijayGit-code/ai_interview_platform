import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';
import { isProd } from '../config/env';

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let message = 'Internal server error';
  let details: unknown;

  if (err instanceof ApiError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Validation failed';
    details = err.flatten().fieldErrors;
  } else if ((err as { code?: number }).code === 11000) {
    status = 409;
    message = 'Duplicate value';
  } else if ((err as { name?: string }).name === 'MulterError') {
    status = 400;
    message = (err as Error).message;
  }

  if (status >= 500) logger.error(`${req.method} ${req.originalUrl}`, err);
  res.status(status).json({ success: false, message, details, ...(isProd ? {} : { stack: (err as Error)?.stack }) });
}

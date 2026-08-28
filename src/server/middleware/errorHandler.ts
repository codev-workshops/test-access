// Centralized error handler. Produces normalized JSON errors and never leaks secrets.

import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/errors';
import { logger } from '../lib/logger';
import type { ApiError } from '../../shared/types/report';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error('Request failed', { code: err.code, message: err.message });
    } else {
      logger.warn('Request rejected', { code: err.code, message: err.message });
    }
    const body: ApiError = { error: { code: err.code, message: err.message } };
    res.status(err.statusCode).json(body);
    return;
  }

  const message = err instanceof Error ? err.message : 'Unknown error';
  logger.error('Unhandled server error', { message });
  const body: ApiError = {
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  };
  res.status(500).json(body);
}

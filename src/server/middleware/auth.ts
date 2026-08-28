// Access-control middleware for the single trusted internal audience.
// When APP_ACCESS_TOKEN is configured, every protected request must present it.
// When it is not configured, access is open (intended for local development only).

import type { Request, Response, NextFunction } from 'express';
import { getConfig } from '../config/env';
import { unauthorized } from '../lib/errors';
import { logger } from '../lib/logger';

let warnedOpenAccess = false;

export function requireAccess(req: Request, _res: Response, next: NextFunction): void {
  const { appAccessToken } = getConfig();

  if (!appAccessToken) {
    if (!warnedOpenAccess) {
      logger.warn('APP_ACCESS_TOKEN is not set; the API is open. Set it before deploying.');
      warnedOpenAccess = true;
    }
    next();
    return;
  }

  const header = req.header('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match || match[1] !== appAccessToken) {
    next(unauthorized('A valid access token is required to view this report.'));
    return;
  }
  next();
}

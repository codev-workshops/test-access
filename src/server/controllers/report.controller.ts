// Report controller: resolves the period, fetches raw data via the active provider,
// aggregates it into a reconciled snapshot, and caches the result.

import type { Request, Response, NextFunction } from 'express';
import { getConfig } from '../config/env';
import { getProvider } from '../services/provider';
import { resolvePeriod } from '../services/period';
import { getCached, setCached } from '../cache/snapshotCache';
import { logger } from '../lib/logger';

export async function getReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const config = getConfig();
    const period = resolvePeriod(req.query);
    const cacheKey = `${config.dataSource}:${period.preset}:${period.from}:${period.to}`;

    const cached = getCached(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const provider = getProvider();
    const snapshot = await provider.buildSnapshot(period, {
      rate: config.acuRate,
      currency: config.currency,
    });

    setCached(cacheKey, snapshot);
    logger.info('Report snapshot generated', {
      dataSource: config.dataSource,
      preset: period.preset,
      organizations: snapshot.organizations.length,
      users: snapshot.users.length,
    });
    res.json(snapshot);
  } catch (err) {
    next(err);
  }
}

export function getHealth(_req: Request, res: Response): void {
  res.json({ status: 'ok', generatedAt: new Date().toISOString() });
}

import { Router } from 'express';
import { getReport, getHealth } from '../controllers/report.controller';
import { requireAccess } from '../middleware/auth';

export const apiRouter = Router();

// Health is unauthenticated for probes.
apiRouter.get('/health', getHealth);

// The report requires access (single trusted audience).
apiRouter.get('/report', requireAccess, getReport);

// Express application assembly. In production it also serves the built SPA assets,
// so a single Node service delivers both the API and the client.

import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { apiRouter } from './routes';
import { errorHandler } from './middleware/errorHandler';
import { getConfig } from './config/env';

export function createApp(): express.Express {
  const app = express();
  app.use(express.json());

  app.use('/api', apiRouter);

  // Serve the built SPA in production (single deployable service).
  if (getConfig().isProduction) {
    const clientDir = path.resolve(process.cwd(), 'dist/client');
    if (fs.existsSync(clientDir)) {
      app.use(express.static(clientDir));
      // SPA fallback for non-API GET requests (Express 5 friendly).
      app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api')) {
          next();
          return;
        }
        res.sendFile(path.join(clientDir, 'index.html'));
      });
    }
  }

  app.use(errorHandler);
  return app;
}

// Server entrypoint.

import { createApp } from './app';
import { getConfig } from './config/env';
import { logger } from './lib/logger';

const config = getConfig();
const app = createApp();

app.listen(config.port, () => {
  logger.info('ACU report server started', {
    port: config.port,
    dataSource: config.dataSource,
    costEnabled: config.acuRate !== null,
  });
});

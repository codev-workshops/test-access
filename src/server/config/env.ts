// Server configuration, validated with zod. Loads .env when present.
// Secrets stay server-side and are never exposed to the browser.

import { z } from 'zod';
import { logger } from '../lib/logger';
import { DEFAULT_CURRENCY } from '../../shared/constants';

// Node 20.12+/24 supports process.loadEnvFile. Loading .env is optional.
try {
  (process as unknown as { loadEnvFile?: (p?: string) => void }).loadEnvFile?.('.env');
} catch {
  // No .env file present; rely on real environment variables.
}

const rawSchema = z.object({
  DATA_SOURCE: z.enum(['sample', 'live']).default('sample'),
  DEVIN_ENTERPRISE_BASE_URL: z.string().url().optional(),
  DEVIN_ENTERPRISE_TOKEN: z.string().min(1).optional(),
  APP_ACCESS_TOKEN: z.string().min(1).optional(),
  ACU_RATE: z.string().optional(),
  ACU_CURRENCY: z.string().default(DEFAULT_CURRENCY),
  PORT: z.string().optional(),
});

export interface ServerConfig {
  dataSource: 'sample' | 'live';
  devinBaseUrl?: string;
  devinToken?: string;
  appAccessToken?: string;
  /** ACU-to-currency rate; null when cost display is disabled. */
  acuRate: number | null;
  currency: string | null;
  port: number;
  isProduction: boolean;
}

function parseRate(raw?: string): number | null {
  if (raw === undefined || raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

let cached: ServerConfig | null = null;

export function getConfig(): ServerConfig {
  if (cached) return cached;

  // Treat empty-string environment variables as unset so optional fields validate.
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === 'string' && value.trim() !== '') cleaned[key] = value;
  }

  const parsed = rawSchema.safeParse(cleaned);
  if (!parsed.success) {
    logger.error('Invalid server configuration', { issues: parsed.error.issues });
    throw new Error('Invalid server configuration. Check your environment variables.');
  }
  const env = parsed.data;
  const acuRate = parseRate(env.ACU_RATE);

  const config: ServerConfig = {
    dataSource: env.DATA_SOURCE,
    devinBaseUrl: env.DEVIN_ENTERPRISE_BASE_URL,
    devinToken: env.DEVIN_ENTERPRISE_TOKEN,
    appAccessToken: env.APP_ACCESS_TOKEN,
    acuRate,
    currency: acuRate !== null ? env.ACU_CURRENCY : null,
    port: env.PORT ? Number(env.PORT) : 8787,
    isProduction: process.env.NODE_ENV === 'production',
  };

  if (config.dataSource === 'live' && (!config.devinBaseUrl || !config.devinToken)) {
    throw new Error(
      'DATA_SOURCE=live requires DEVIN_ENTERPRISE_BASE_URL and DEVIN_ENTERPRISE_TOKEN to be set.',
    );
  }

  cached = config;
  return config;
}

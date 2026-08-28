// Minimal structured logger. All messages are English (US).
// Secrets (tokens) are never passed to this logger; callers must not log them.

type Level = 'info' | 'warn' | 'error';

const SECRET_KEYS = ['token', 'authorization', 'password', 'secret', 'apiKey'];

function redact(meta: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!meta) return meta;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    out[key] = SECRET_KEYS.some((s) => key.toLowerCase().includes(s.toLowerCase()))
      ? '[redacted]'
      : value;
  }
  return out;
}

function log(level: Level, message: string, meta?: Record<string, unknown>): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(redact(meta) ?? {}),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => log('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => log('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => log('error', message, meta),
};

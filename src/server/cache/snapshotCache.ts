// Simple in-memory TTL cache for report snapshots, keyed by reporting period.

import type { ReportSnapshot } from '../../shared/types/report';

interface Entry {
  value: ReportSnapshot;
  expiresAt: number;
}

const TTL_MS = 5 * 60 * 1000; // 5 minutes
const store = new Map<string, Entry>();

export function getCached(key: string): ReportSnapshot | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function setCached(key: string, value: ReportSnapshot): void {
  store.set(key, { value, expiresAt: Date.now() + TTL_MS });
}

export function clearCache(): void {
  store.clear();
}

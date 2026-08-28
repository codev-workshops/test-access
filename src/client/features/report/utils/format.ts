// Formatting helpers. All output is English (US).

import type { Money } from '@shared/types/report';

const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const INTEGER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatAcu(value: number): string {
  return NUMBER.format(value);
}

export function formatInt(value: number): string {
  return INTEGER.format(value);
}

export function formatCurrency(money: Money | null): string {
  if (!money) return '—';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: money.currency,
      maximumFractionDigits: 2,
    }).format(money.amount);
  } catch {
    return `${INTEGER.format(money.amount)} ${money.currency}`;
  }
}

export function formatRatio(value: number | null, suffix = ''): string {
  if (value === null) return 'N/A';
  return `${NUMBER.format(value)}${suffix}`;
}

export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

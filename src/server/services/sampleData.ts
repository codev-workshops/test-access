// Sample (demo) data provider. Produces deterministic, realistic-looking data so the
// app can be previewed without real credentials. This is CLEARLY flagged as sample data
// in the API response and the UI; it is never presented as a delivered report.

import type { ReportingPeriod } from '../../shared/types/period';
import type { ReportSnapshot } from '../../shared/types/report';
import type { DataProvider, BuildOptions, RawData, RawOrg, RawUser, RawUsageRecord } from './types';
import { buildReportSnapshot } from './reportAggregator';

// Deterministic PRNG (mulberry32) so results are stable across runs.
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORG_NAMES = [
  'Payments',
  'Platform',
  'Data & Analytics',
  'Growth',
  'Mobile',
  'Infrastructure',
  'Security',
  'Design Systems',
];

const FIRST_NAMES = [
  'Alex', 'Priya', 'Diego', 'Mei', 'Sam', 'Fatima', 'Liam', 'Yuki', 'Noah', 'Aisha',
  'Ethan', 'Sofia', 'Omar', 'Hana', 'Lucas', 'Nina', 'Ravi', 'Elena', 'Jonas', 'Amara',
  'Chen', 'Maya', 'Tomas', 'Zara', 'Ivan', 'Leila', 'Marco', 'Anya', 'Kofi', 'Ingrid',
  'Pablo', 'Sana', 'Kenji', 'Rosa', 'Bilal', 'Greta', 'Hugo', 'Nadia', 'Felix', 'Lena',
  'Arjun', 'Clara', 'Mateo', 'Yara', 'Oscar', 'Freya', 'Dmitri', 'Layla',
];

const LAST_NAMES = [
  'Rivera', 'Sharma', 'Torres', 'Lin', 'Carter', 'Khan', 'Murphy', 'Tanaka', 'Bennett', 'Hassan',
  'Kim', 'Rossi', 'Haddad', 'Suzuki', 'Silva', 'Novak', 'Patel', 'Costa', 'Weber', 'Okafor',
  'Wang', 'Nguyen', 'Moreau', 'Ahmed', 'Petrov', 'Haas', 'Bianchi', 'Sokolov', 'Mensah', 'Larsen',
];

function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function generate(period: ReportingPeriod): RawData {
  const rand = mulberry32(0x5eed1234);

  const orgs: RawOrg[] = ORG_NAMES.map((name, i) => ({ id: `org_${i + 1}`, name }));

  const userCount = 48;
  const users: RawUser[] = [];
  for (let i = 0; i < userCount; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const primaryOrg = orgs[Math.floor(rand() * orgs.length)].id;
    const orgIds = [primaryOrg];
    // ~30% of users belong to a second organization (multi-org).
    if (rand() < 0.3) {
      let secondary = orgs[Math.floor(rand() * orgs.length)].id;
      if (secondary === primaryOrg) secondary = orgs[(orgs.findIndex((o) => o.id === primaryOrg) + 1) % orgs.length].id;
      orgIds.push(secondary);
    }
    users.push({
      id: `usr_${i + 1}`,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@codev.example`,
      orgIds,
    });
  }

  const dates = dateRange(period.from, period.to);
  const records: RawUsageRecord[] = [];

  for (const user of users) {
    // Per-user activity level and PR productivity vary to make the report interesting.
    const activity = 0.4 + rand() * 1.6; // multiplier on daily ACU
    const prEfficiency = 6 + rand() * 12; // ACUs per merged PR (target)
    const activeShare = 0.35 + rand() * 0.5; // fraction of days with any activity

    for (const date of dates) {
      if (rand() > activeShare) continue; // idle day
      const dayAcu = round1((2 + rand() * 10) * activity);
      if (dayAcu <= 0) continue;
      const sessions = 1 + Math.floor(rand() * 4);
      const mergedPrs = rand() < dayAcu / (prEfficiency * 3) ? 1 + Math.floor(rand() * 2) : 0;

      // Split the day's activity across the user's organizations.
      const orgForDay =
        user.orgIds.length === 1 || rand() < 0.7
          ? user.orgIds[0]
          : user.orgIds[1];

      records.push({
        userId: user.id,
        orgId: orgForDay,
        date,
        acu: dayAcu,
        sessions,
        mergedPrs,
      });
    }
  }

  return { orgs, users, records, warnings: [], missingResources: [] };
}

export const sampleDataProvider: DataProvider = {
  isSample: true,
  async buildSnapshot(period: ReportingPeriod, opts: BuildOptions): Promise<ReportSnapshot> {
    const raw = generate(period);
    return buildReportSnapshot(raw, period, {
      rate: opts.rate,
      currency: opts.currency,
      isSample: true,
    });
  },
};

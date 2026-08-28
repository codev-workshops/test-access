import { describe, it, expect } from 'vitest';
import { acuPerMergedPr, avgAcuPerSession } from '../../src/server/services/productivity';

describe('productivity', () => {
  it('computes ACUs per merged PR from its inputs', () => {
    expect(acuPerMergedPr(20, 4)).toBe(5);
  });

  it('returns null (N/A) when there are no merged PRs', () => {
    expect(acuPerMergedPr(20, 0)).toBeNull();
  });

  it('computes average ACUs per session', () => {
    expect(avgAcuPerSession(9, 3)).toBe(3);
  });

  it('returns null when there are no sessions', () => {
    expect(avgAcuPerSession(9, 0)).toBeNull();
  });
});

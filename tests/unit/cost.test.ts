import { describe, it, expect } from 'vitest';
import { computeCost } from '../../src/server/services/cost';

describe('cost', () => {
  it('hides cost when no rate is configured', () => {
    expect(computeCost(100, null, 'USD')).toBeNull();
  });

  it('hides cost when no currency is configured', () => {
    expect(computeCost(100, 0.02, null)).toBeNull();
  });

  it('applies the configured rate', () => {
    expect(computeCost(100, 0.02, 'USD')).toEqual({ amount: 2, currency: 'USD' });
  });
});

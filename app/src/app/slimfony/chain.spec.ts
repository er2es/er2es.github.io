import { describe, expect, it } from 'vitest';
import { CHAIN, GOAL_US, GUARD_US, NOT_FOUND, SCENARIOS, SHIFTS, below, find, fmt, isJwt, latency, share } from './chain';

describe('the figures of the page', () => {
  it('keep p50 <= p95 <= p99 and stay under the CI guard', () => {
    const all = [NOT_FOUND, ...SCENARIOS.flatMap((s) => [s.remembered, ...(s.every ? [s.every] : [])])];
    for (const l of all) {
      expect(l.p50).toBeLessThanOrEqual(l.p95);
      expect(l.p95).toBeLessThanOrEqual(l.p99);
      expect(l.p95).toBeLessThan(GUARD_US);
    }
  });
  it('has the README numbers', () => {
    expect(latency('public', false).p95).toBe(11.5);
    expect(latency('authenticated', false).p95).toBe(12.9);
    expect(latency('eddsa', true).p95).toBe(60.3);
    expect(latency('rs256', true).p95).toBe(57.2);
    expect(latency('es256', true).p95).toBe(95.4);
  });
  it('knows which routes carry a JWT', () => {
    expect(['public', 'authenticated', 'rs256', 'es256', 'eddsa'].map((r) => isJwt(r as never))).toEqual([false, false, true, true, true]);
  });
  it('ignores "every request" where there is no signature', () => {
    expect(latency('public', true)).toEqual(latency('public', false));
    expect(latency('rs256', true)).not.toEqual(latency('rs256', false));
  });
  it('falls back to the first scenario for an unknown route', () => {
    expect(find('nope' as never)).toBe(SCENARIOS[0]);
  });
});

describe('the table of what the new PHP changed', () => {
  it('lists the rows of the README, newest column fastest', () => {
    expect(SHIFTS).toHaveLength(6);
    for (const r of SHIFTS) {
      const p50 = (x: string): number => Number(x.split(' / ')[0]);
      expect(p50(r.v2)).toBeLessThan(p50(r.php));
      expect(p50(r.php)).toBeLessThan(p50(r.before));
    }
  });
});

describe('scales and words', () => {
  it('takes a share of a scale, at most all of it', () => {
    expect(share(250, 1000)).toBe(0.25);
    expect(share(2000, 1000)).toBe(1);
  });
  it('prints one decimal and counts the goal', () => {
    expect(fmt(44)).toBe('44.0');
    expect(below(12.9)).toBe(77);
    expect(GOAL_US).toBe(1000);
  });
  it('lists the chain in order', () => {
    expect(CHAIN[0]).toBe('Metrics');
    expect(CHAIN).toContain('Auth');
  });
});

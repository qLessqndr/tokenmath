import { describe, it, expect } from 'vitest';
import { requestCost, monthlyCost, compare, tierFor, estimateTokens } from '../src/lib/cost.js';

const m = { input: 2, cached_input: 0.2, output: 10, context: 1_000_000 };
const tiered = { input: 2, cached_input: 0.2, output: 12, long: { threshold: 200_000, input: 4, cached_input: 0.4, output: 18 } };
const noCache = { input: 3, cached_input: null, output: 15 };

describe('requestCost', () => {
  it('1M in + 1M out = input + output price', () => expect(requestCost(m, { inputTokens: 1e6, outputTokens: 1e6 }).total).toBeCloseTo(12, 12));
  it('typical chat call: 2,000 in / 500 out at $2/$10 = $0.009', () => expect(requestCost(m, { inputTokens: 2000, outputTokens: 500 }).total).toBeCloseTo(0.009, 12));
  it('caching: 50% of 1M cached → 0.5×2 + 0.5×0.2 = 1.1', () => expect(requestCost(m, { inputTokens: 1e6, outputTokens: 0, cachedShare: 0.5 }).total).toBeCloseTo(1.1, 12));
  it('caching ignored when the model has no published cached price', () => {
    const r = requestCost(noCache, { inputTokens: 1e6, outputTokens: 0, cachedShare: 1 });
    expect(r.total).toBeCloseTo(3, 12); expect(r.cachingApplied).toBe(false);
  });
  it('batch multiplier halves everything', () => expect(requestCost(m, { inputTokens: 1e6, outputTokens: 1e6, batchMultiplier: 0.5 }).total).toBeCloseTo(6, 12));
  it('long-context tier applies only above the threshold', () => {
    expect(tierFor(tiered, 200_000).tier).toBe('standard');
    const r = requestCost(tiered, { inputTokens: 200_001, outputTokens: 1000 });
    expect(r.tier).toBe('long');
    expect(r.total).toBeCloseTo((200_001 * 4 + 1000 * 18) / 1e6, 12);
  });
  it('zero tokens = zero cost', () => expect(requestCost(m, { inputTokens: 0, outputTokens: 0 }).total).toBe(0));
  it('rejects bad input', () => {
    expect(() => requestCost(m, { inputTokens: -1, outputTokens: 0 })).toThrow();
    expect(() => requestCost(m, { inputTokens: NaN, outputTokens: 0 })).toThrow();
    expect(() => requestCost(m, { inputTokens: 1, outputTokens: 1, cachedShare: 1.5 })).toThrow();
    expect(() => requestCost(m, { inputTokens: 1, outputTokens: 1, batchMultiplier: 0 })).toThrow();
  });
});

describe('monthly and compare', () => {
  it('1,000 req/day × 30 days', () => expect(monthlyCost(m, { inputTokens: 2000, outputTokens: 500 }, 1000)).toBeCloseTo(270, 9));
  it('ranks cheapest first and drops models whose context is too small', () => {
    const small = { name: 's', input: 0.1, cached_input: null, output: 0.1, context: 1000 };
    const r = compare([{ ...m, name: 'a' }, { ...noCache, name: 'b' }, small], { inputTokens: 2000, outputTokens: 500 }, 10);
    expect(r.map((x) => x.model.name)).toEqual(['a', 'b']);
  });
  it('token estimate ≈ chars/4, rounded up', () => { expect(estimateTokens('abcd')).toBe(1); expect(estimateTokens('abcde')).toBe(2); expect(estimateTokens('')).toBe(0); });
});

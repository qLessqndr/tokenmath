import { describe, it, expect } from 'vitest';
import data from '../data/prices.json';
import { priceOn } from '../src/lib/prices.js';

const by = Object.fromEntries(data.models.map((m) => [m.id, m]));

describe('Google (official snapshot 2026-12-19) and scheduled changes', () => {
  it('Gemini Carbon 4 / 0.20 / 20', () => expect([by['gemini-4-carbon'].input, by['gemini-4-carbon'].cached_input, by['gemini-4-carbon'].output]).toEqual([4, 0.2, 20]));
  it('Gemini 3.8 Flash doubles on 2027-01-01', () => {
    expect(priceOn(by['gemini-3.8-flash'], '2026-12-31').input).toBe(0.75);
    const after = priceOn(by['gemini-3.8-flash'], '2027-01-01');
    expect([after.input, after.cached_input, after.output]).toEqual([1.5, 0.15, 7.5]);
  });
  it('a scheduled change is folded into the base price within 30 days of taking effect', () => {
    // Fails 30 days after a change starts, as a reminder to move `next` into the base price and re-verify.
    const limit = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    for (const m of data.models.filter((x) => x.next)) expect(m.next.from > limit, m.id).toBe(true);
  });
});

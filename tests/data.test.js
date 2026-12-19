import { describe, it, expect } from 'vitest';
import data from '../data/prices.json';
import { publishedModels } from '../src/lib/prices.js';

const OFFICIAL = ['platform.claude.com', 'developers.openai.com', 'ai.google.dev'];

describe('price data integrity', () => {
  it('every model has a known provider with an official source URL', () => {
    for (const m of data.models) {
      const p = data.providers[m.provider];
      expect(p, m.id).toBeTruthy();
      expect(OFFICIAL).toContain(new URL(p.source_url).hostname);
    }
  });
  it('verified entries carry a verification date and non-negative prices', () => {
    for (const m of data.models.filter((x) => x.status === 'verified')) {
      expect(m.verified_on, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const k of ['input', 'output']) expect(m[k], `${m.id}.${k}`).toBeGreaterThanOrEqual(0);
    }
  });
  it('status is only verified or candidate; ids are unique', () => {
    for (const m of data.models) expect(['verified', 'candidate']).toContain(m.status);
    expect(new Set(data.models.map((m) => m.id)).size).toBe(data.models.length);
  });
  it('production never publishes candidates', () => {
    expect(publishedModels(data, false).every((m) => m.status === 'verified')).toBe(true);
  });
});

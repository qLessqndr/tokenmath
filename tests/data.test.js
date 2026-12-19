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
describe('verified prices match the official snapshots (2026-12-19)', () => {
  const by = Object.fromEntries(data.models.map((m) => [m.id, m]));
  it('Anthropic', () => {
    expect([by['claude-opus-5-5'].input, by['claude-opus-5-5'].cached_input, by['claude-opus-5-5'].output]).toEqual([4, 0.2, 20]);
    expect(by['claude-haiku-5-5'].long).toEqual({ threshold: 100000, input: 0.5, cached_input: 0.05, output: 2.5 });
  });
  it('OpenAI', () => {
    expect([by['gpt-6.3-astra'].input, by['gpt-6.3-astra'].cached_input, by['gpt-6.3-astra'].output]).toEqual([8, 0.4, 40]);
    expect(by['gpt-6-luna'].long.threshold).toBe(272000);
  });
});

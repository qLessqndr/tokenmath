import { describe, it, expect } from 'vitest';
import { weightsBytes, kvCacheBytes, vramEstimate, maxContextFor, GiB } from '../src/lib/vram.js';
import { specFromConfig } from '../scripts/modelspec.js';
import data from '../data/models.json';

// Qwen3-8B as in its config.json: 36 layers, 8 KV heads, head_dim 128.
const qwen8 = { params: 8_190_735_360, native_bytes: 16_381_549_654, attention: 'gqa', layers: 36, kv_heads: 8, head_dim: 128, full_layers: 36, sliding_layers: 0, sliding_window: null };
// gpt-oss-20b: 24 layers, half sliding with a 128-token window.
const oss = { params: 20_914_757_184, native_bytes: 13_761_353_259, attention: 'gqa', layers: 24, kv_heads: 8, head_dim: 64, full_layers: 12, sliding_layers: 12, sliding_window: 128 };
const mla = { params: 1e9, native_bytes: 2e9, attention: 'mla', layers: 47, mla_dim: 576 };

describe('weights', () => {
  it('BF16 = 2 bytes/param, Q4_0 = 18/32, native = file size', () => {
    expect(weightsBytes(qwen8, 'bf16')).toBe(16_381_470_720);
    expect(weightsBytes(qwen8, 'q4_0')).toBe(8_190_735_360 * 18 / 32);
    expect(weightsBytes(qwen8, 'native')).toBe(16_381_549_654);
    expect(() => weightsBytes(qwen8, 'q3')).toThrow();
  });
});

describe('KV cache', () => {
  it('Qwen3-8B: 2 × 36 × 8 × 128 × 2 B = 147,456 B/token; 32,768 tokens = 4.5 GiB', () => {
    expect(kvCacheBytes(qwen8, 1)).toBe(147_456);
    expect(kvCacheBytes(qwen8, 32_768) / GiB).toBe(4.5);
  });
  it('FP8 KV halves it; sequences multiply it', () => {
    expect(kvCacheBytes(qwen8, 1000, { kvBytes: 1 })).toBe(kvCacheBytes(qwen8, 1000) / 2);
    expect(kvCacheBytes(qwen8, 1000, { sequences: 4 })).toBe(kvCacheBytes(qwen8, 1000) * 4);
  });
  it('sliding-window layers stop growing past the window', () => {
    const perLayerTok = 2 * 8 * 64 * 2;
    expect(kvCacheBytes(oss, 100)).toBe(perLayerTok * (12 * 100 + 12 * 100));
    expect(kvCacheBytes(oss, 10_000)).toBe(perLayerTok * (12 * 10_000 + 12 * 128));
  });
  it('MLA caches one latent per token per layer', () => expect(kvCacheBytes(mla, 1000)).toBe(47 * 576 * 2 * 1000));
  it('rejects bad input', () => {
    expect(() => kvCacheBytes(qwen8, -1)).toThrow();
    expect(() => kvCacheBytes(qwen8, 10, { sequences: 0 })).toThrow();
  });
});

describe('estimate and max context', () => {
  it('total = weights + kv + overhead', () => {
    const e = vramEstimate(qwen8, { precision: 'bf16', context: 32_768, overheadPct: 10 });
    expect(e.total).toBeCloseTo(16_381_470_720 * 1.1 + 4.5 * GiB, 0);
  });
  it('max context is consistent with the estimate', () => {
    const opts = { precision: 'q4_0', overheadPct: 10 };
    const n = maxContextFor(qwen8, 8, opts);
    expect(n).toBeGreaterThan(0);
    expect(vramEstimate(qwen8, { ...opts, context: n }).total).toBeLessThanOrEqual(8 * GiB);
    expect(vramEstimate(qwen8, { ...opts, context: n + 1 }).total).toBeGreaterThan(8 * GiB);
    expect(maxContextFor(qwen8, 4, { precision: 'bf16' })).toBe(0);
  });
  it('max context with sliding layers (binary search) is consistent too', () => {
    const n = maxContextFor(oss, 16, { precision: 'native' });
    expect(vramEstimate(oss, { precision: 'native', context: n }).total).toBeLessThanOrEqual(16 * GiB);
    expect(vramEstimate(oss, { precision: 'native', context: n + 1 }).total).toBeGreaterThan(16 * GiB);
  });
});

describe('config parsing', () => {
  it('reads GQA, sliding window and MLA; refuses hybrid models', () => {
    expect(specFromConfig({ num_hidden_layers: 36, num_attention_heads: 32, num_key_value_heads: 8, head_dim: 128 })).toMatchObject({ attention: 'gqa', kv_heads: 8, full_layers: 36 });
    expect(specFromConfig({ num_hidden_layers: 4, num_attention_heads: 8, hidden_size: 512, layer_types: ['sliding_attention', 'full_attention', 'sliding_attention', 'full_attention'], sliding_window: 128 })).toMatchObject({ head_dim: 64, kv_heads: 8, sliding_layers: 2, full_layers: 2 });
    expect(specFromConfig({ num_hidden_layers: 47, num_attention_heads: 20, kv_lora_rank: 512, qk_rope_head_dim: 64 })).toMatchObject({ attention: 'mla', mla_dim: 576 });
    expect(() => specFromConfig({ num_hidden_layers: 8, num_attention_heads: 8, hidden_size: 64, hybrid_override_pattern: 'MEM*' })).toThrow();
    expect(() => specFromConfig({ num_hidden_layers: 2, num_attention_heads: 2, hidden_size: 64, layer_types: ['linear_attention', 'full_attention'] })).toThrow();
  });
  it('fetched data has the fields the calculator needs', () => {
    expect(data.models.length).toBeGreaterThan(5);
    for (const m of data.models) {
      expect(m.params, m.id).toBeGreaterThan(0);
      expect(m.native_bytes, m.id).toBeGreaterThan(0);
      if (m.attention === 'mla') expect(m.mla_dim).toBeGreaterThan(0);
      else expect(m.kv_heads * m.head_dim * (m.full_layers + m.sliding_layers), m.id).toBeGreaterThan(0);
    }
  });
});
describe('page example (Qwen3 8B)', () => {
  it('BF16 + 32,768 ctx ≈ 21.3 GB; Q4_0 ≈ 9.2 GB', () => {
    expect(vramEstimate(qwen8, { precision: 'bf16', context: 32_768 }).total / GiB).toBeCloseTo(21.28, 2);
    expect(vramEstimate(qwen8, { precision: 'q4_0', context: 32_768 }).total / GiB).toBeCloseTo(9.22, 2);
  });
});

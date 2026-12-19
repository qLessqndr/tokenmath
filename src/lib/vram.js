// GPU memory needed to run an LLM: weights + KV cache + runtime overhead. Pure functions, unit-tested.
export const GiB = 1024 ** 3;

// Bytes per weight. Q4_0 / Q8_0 follow llama.cpp's block layout (ggml-common.h):
// Q4_0 = 32 weights in 18 bytes (fp16 scale + 16 bytes of 4-bit quants); Q8_0 = 32 weights in 34 bytes.
export const PRECISIONS = {
  native: { label: 'As published (safetensors file size)', bytes: null },
  bf16: { label: 'BF16 / FP16 (16-bit)', bytes: 2 },
  fp8: { label: 'FP8 / INT8 (8-bit)', bytes: 1 },
  q8_0: { label: 'GGUF Q8_0 (8.5 bits/weight)', bytes: 34 / 32 },
  q4_0: { label: 'GGUF Q4_0 (4.5 bits/weight)', bytes: 18 / 32 },
};

export function weightsBytes(model, precision) {
  const p = PRECISIONS[precision];
  if (!p) throw new RangeError(`unknown precision ${precision}`);
  return p.bytes == null ? model.native_bytes : model.params * p.bytes;
}

/** KV cache bytes for `context` tokens per sequence × `sequences` concurrent sequences. kvBytes: 2 (FP16/BF16) or 1 (FP8/Q8). */
export function kvCacheBytes(model, context, { kvBytes = 2, sequences = 1 } = {}) {
  if (!(context >= 0) || !Number.isFinite(context)) throw new RangeError('context must be ≥ 0');
  if (!(sequences >= 1)) throw new RangeError('sequences must be ≥ 1');
  let perSeq;
  if (model.attention === 'mla') {
    perSeq = model.layers * model.mla_dim * kvBytes * context;
  } else {
    const perTokenPerLayer = 2 * model.kv_heads * model.head_dim * kvBytes; // K and V
    const slidingTokens = model.sliding_layers ? Math.min(context, model.sliding_window) : 0;
    perSeq = perTokenPerLayer * (model.full_layers * context + model.sliding_layers * slidingTokens);
  }
  return perSeq * sequences;
}

/** Total estimate. overheadPct: runtime buffers/activations as % of weights (an assumption the user can change). */
export function vramEstimate(model, { precision = 'native', context = 8192, kvBytes = 2, sequences = 1, overheadPct = 10 } = {}) {
  if (!(overheadPct >= 0 && overheadPct <= 100)) throw new RangeError('overheadPct must be 0–100');
  const weights = weightsBytes(model, precision);
  const kv = kvCacheBytes(model, context, { kvBytes, sequences });
  const overhead = (weights * overheadPct) / 100;
  return { weights, kv, overhead, total: weights + kv + overhead };
}

/** Largest context (tokens per sequence) that fits in `vramGiB`, or 0 if the weights alone don't fit. */
export function maxContextFor(model, vramGiB, opts = {}) {
  const base = vramEstimate(model, { ...opts, context: 0 });
  const free = vramGiB * GiB - base.total;
  if (free <= 0) return 0;
  const perToken = kvCacheBytes(model, 1, opts);
  if (model.attention !== 'mla' && model.sliding_layers) {
    // Binary search: sliding layers stop growing past the window.
    let lo = 0, hi = 10_000_000;
    while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (kvCacheBytes(model, mid, opts) <= free) lo = mid; else hi = mid - 1; }
    return lo;
  }
  return Math.floor(free / perToken);
}

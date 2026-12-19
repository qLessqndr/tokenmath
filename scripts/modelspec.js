// Derives the KV-cache-relevant architecture from a Hugging Face config.json.
export function specFromConfig(cfg) {
  const c = cfg.text_config ?? cfg;
  const layers = c.num_hidden_layers;
  const heads = c.num_attention_heads;
  // Hybrid/recurrent or sparse-index architectures keep extra state we don't size exactly: skip instead of guessing.
  const exotic = Object.keys(c).filter((k) => /mamba|ssm|hybrid|linear_(attn|key|value|conv)|^index_/.test(k));
  if (exotic.length) throw new Error(`unsupported architecture keys: ${exotic.slice(0, 3).join(', ')}`);
  if (!(layers > 0 && heads > 0)) throw new Error('missing layer/head counts');
  if (c.kv_lora_rank) {
    // Multi-head latent attention: engines with MLA support cache one compressed latent + rope key per token per layer.
    return { attention: 'mla', layers, mla_dim: c.kv_lora_rank + (c.qk_rope_head_dim ?? 0) };
  }
  const kvHeads = c.num_key_value_heads ?? heads;
  const headDim = c.head_dim ?? c.hidden_size / heads;
  if (!Number.isInteger(headDim)) throw new Error('cannot derive head_dim');
  let full = layers, sliding = 0, window = null;
  if (Array.isArray(c.layer_types)) {
    const known = new Set(['full_attention', 'sliding_attention']);
    const unknown = c.layer_types.filter((t) => !known.has(t));
    if (unknown.length) throw new Error(`unsupported layer types: ${[...new Set(unknown)].join(', ')}`);
    sliding = c.layer_types.filter((t) => t === 'sliding_attention').length;
    full = layers - sliding;
    if (sliding) window = c.sliding_window;
    if (sliding && !(window > 0)) throw new Error('sliding layers without window');
  }
  return { attention: 'gqa', layers, kv_heads: kvHeads, head_dim: headDim, full_layers: full, sliding_layers: sliding, sliding_window: window };
}

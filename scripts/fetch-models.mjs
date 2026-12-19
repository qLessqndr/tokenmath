// Reads model specs from Hugging Face (the model authors' own files) and writes data/models.json.
// Sources per model: https://huggingface.co/api/models/<id> (safetensors parameter counts + file size)
// and https://huggingface.co/<id>/resolve/main/config.json (architecture). Gated models are skipped.
// Models whose attention we can't size exactly (e.g. linear/recurrent layers) are skipped, not guessed.
import { readFile, writeFile } from 'node:fs/promises';
import { specFromConfig } from './modelspec.js';

const list = JSON.parse(await readFile(new URL('../data/models.list.json', import.meta.url)));
const today = new Date().toISOString().slice(0, 10);
const UA = { 'User-Agent': 'tokenmath-model-specs/1.0 (+https://tokenmath-cqw.pages.dev/about/)' };

async function json(url) {
  const r = await fetch(url, { headers: UA, redirect: 'follow' });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  return r.json();
}

const out = [];
const skipped = [];
for (const { id, name } of list.models) {
  try {
    const info = await json(`https://huggingface.co/api/models/${id}`);
    if (info.gated) throw new Error('gated (config not public)');
    const st = info.safetensors;
    if (!st?.total || !st.totalFileSize) throw new Error('no safetensors metadata');
    const cfg = await json(`https://huggingface.co/${id}/resolve/main/config.json`);
    const spec = specFromConfig(cfg);
    const c = cfg.text_config ?? cfg;
    out.push({
      id, name,
      url: `https://huggingface.co/${id}`,
      config_url: `https://huggingface.co/${id}/blob/main/config.json`,
      params: st.total,
      native_bytes: st.totalFileSize,
      native_dtypes: Object.keys(st.parameters),
      moe: Boolean(c.num_experts || c.num_local_experts || c.n_routed_experts),
      max_context: c.max_position_embeddings ?? null,
      ...spec,
      fetched_on: today,
    });
    console.log(`ok ${id}`);
  } catch (e) {
    skipped.push({ id, reason: e.message });
    console.error(`skip ${id}: ${e.message}`);
  }
}
await writeFile(new URL('../data/models.json', import.meta.url), JSON.stringify({ fetched_on: today, models: out, skipped }, null, 2) + '\n');
if (!out.length) process.exit(1);

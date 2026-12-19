// Downloads each provider's official pricing page and saves a plain-text snapshot in sources/snapshots/.
// Runs in GitHub Actions (open network). It never edits data/prices.json: changes are reviewed by a human or the review session.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { htmlToText } from './htmltext.js';

const data = JSON.parse(await readFile(new URL('../data/prices.json', import.meta.url)));
await mkdir(new URL('../sources/snapshots/', import.meta.url), { recursive: true });
const failures = [];
for (const [id, p] of Object.entries(data.providers)) {
  // Prefer a markdown version when the docs site offers one (more stable than HTML).
  const urls = id === 'anthropic' ? [p.source_url + '.md', p.source_url] : [p.source_url];
  let text = null;
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'tokenmath-price-check/1.0 (+https://tokenmath.pages.dev/about/)' }, redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.text();
      text = url.endsWith('.md') ? body : htmlToText(body);
      if (text.length < 500) throw new Error(`suspiciously short page (${text.length} chars): layout change or bot block?`);
      console.log(`ok ${id} ${url} ${text.length} chars`);
      break;
    } catch (e) { console.error(`fail ${id} ${url}: ${e.message}`); text = null; }
  }
  if (text) await writeFile(new URL(`../sources/snapshots/${id}.txt`, import.meta.url), text);
  else failures.push(id);
}
if (failures.length) { console.error(`FAILED: ${failures.join(', ')}`); process.exit(1); }

# Changelog

## 2026-12-19
- Site skeleton (English): home, pricing table, about, privacy, terms; SEO layout, JSON-LD, sitemap, robots.
- Pilot tool: LLM API cost calculator (caching, batch, long-context tiers) + embeddable version.
- Price data gate: only verified prices are published; candidates visible in preview only.
- Daily official-pricing snapshot workflow (opens PRs/issues, never publishes by itself).
- First verified prices (official pages read by the snapshot job on 2026-12-19): Anthropic Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5; OpenAI GPT-6.3 Astra, GPT-6.2 Sol, GPT-6.1 Terra, GPT-6 Luna; batch = 50% for both. Earlier candidates "GPT-6 Astra" and "GPT-6.1 Sol" were wrong and never published.
- Google not yet verified: its pricing page came back empty to the snapshot job; fetcher now tries markdown variants and logs the raw page start.
- Google verified from the official page (markdown variant): Gemini Carbon, Neon, Helium, Hydrogen, 3.8 Flash, 3.5 Flash-Lite; batch = 50%. Gemini 3.8 Flash price doubles on 2027-01-01 (handled as a scheduled change). Preview-only candidates removed.
- New tool: LLM VRAM calculator (/llm-vram-calculator/) + embed. 16 open models with specs read from Hugging Face config.json and safetensors metadata (gated, hybrid/recurrent and sparse-index models skipped, not guessed). GQA, sliding-window and MLA KV cache; Q4_0/Q8_0 sizes from llama.cpp block layouts. Weekly model-specs workflow (PR only).
- promo/search-console.md: steps for Google Search Console.

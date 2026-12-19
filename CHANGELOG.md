# Changelog

## 2026-12-19
- Site skeleton (English): home, pricing table, about, privacy, terms; SEO layout, JSON-LD, sitemap, robots.
- Pilot tool: LLM API cost calculator (caching, batch, long-context tiers) + embeddable version.
- Price data gate: only verified prices are published; candidates visible in preview only.
- Daily official-pricing snapshot workflow (opens PRs/issues, never publishes by itself).
- First verified prices (official pages read by the snapshot job on 2026-12-19): Anthropic Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5; OpenAI GPT-6.3 Astra, GPT-6.2 Sol, GPT-6.1 Terra, GPT-6 Luna; batch = 50% for both. Earlier candidates "GPT-6 Astra" and "GPT-6.1 Sol" were wrong and never published.
- Google not yet verified: its pricing page came back empty to the snapshot job; fetcher now tries markdown variants and logs the raw page start.

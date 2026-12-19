# tokenmath

Verified AI API pricing and LLM cost calculators. Static Astro site, logic in `src/lib/` (vanilla JS) with Vitest tests.

- `npm run dev`: local preview · `SHOW_UNVERIFIED=1 npm run dev` to see candidate prices (labelled)
- `npm test`: tests · `npm run ci`: tests + build (also the Cloudflare Pages build command: failing tests = no deploy)

## Price data rules
- `data/prices.json` is the only source of numbers. Only `status: "verified"` entries are published.
- A price is verified only after reading it on the provider's official page (`source_url`). Set `verified_on` to that date.
- `.github/workflows/prices.yml` saves daily text snapshots of the official pages in `sources/snapshots/` and opens a PR when they change. It never edits prices by itself. If a page can't be read it opens an issue, and the site keeps the last verified values.
- Repo setting needed: *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests*.

## Cloudflare Pages
Preset Astro · build `npm run ci` · output `dist` · env `NODE_VERSION=22`, `SITE_URL=https://tokenmath-cqw.pages.dev` (or the final domain).

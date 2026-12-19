import data from '../../data/prices.json';

// Production shows only verified prices. Set SHOW_UNVERIFIED=1 for a local preview (values are then labelled as unverified).
const showUnverified = import.meta.env?.SHOW_UNVERIFIED === '1' || (typeof process !== 'undefined' && process.env.SHOW_UNVERIFIED === '1');

/** Applies an announced price change if `today` (YYYY-MM-DD) is on/after its start date. */
export function priceOn(m, today) {
  if (m.next && today >= m.next.from) {
    const { from, ...prices } = m.next;
    return { ...m, ...prices, priceNote: `Price since ${from}.` };
  }
  if (m.next) return { ...m, priceNote: `Rises to $${m.next.input.toFixed(2)} input / $${m.next.output.toFixed(2)} output on ${m.next.from}.` };
  return m;
}

export function publishedModels(d = data, includeUnverified = showUnverified, today = new Date().toISOString().slice(0, 10)) {
  return d.models
    .filter((m) => m.status === 'verified' || includeUnverified)
    .map((m) => ({ ...priceOn(m, today), providerName: d.providers[m.provider].name, source_url: d.providers[m.provider].source_url }));
}
export const providers = data.providers;
export const previewMode = showUnverified;

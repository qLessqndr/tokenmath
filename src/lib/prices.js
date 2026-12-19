import data from '../../data/prices.json';

// Production shows only verified prices. Set SHOW_UNVERIFIED=1 for a local preview (values are then labelled as unverified).
const showUnverified = import.meta.env?.SHOW_UNVERIFIED === '1' || (typeof process !== 'undefined' && process.env.SHOW_UNVERIFIED === '1');

export function publishedModels(d = data, includeUnverified = showUnverified) {
  return d.models
    .filter((m) => m.status === 'verified' || includeUnverified)
    .map((m) => ({ ...m, providerName: d.providers[m.provider].name, source_url: d.providers[m.provider].source_url }));
}
export const providers = data.providers;
export const previewMode = showUnverified;

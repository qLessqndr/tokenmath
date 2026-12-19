// Cost math for LLM API calls. Prices are USD per 1M tokens. Pure functions, unit-tested.

const M = 1_000_000;

/** Price row that applies to a prompt of `promptTokens` (long-context tier if the model has one and it's exceeded). */
export function tierFor(model, promptTokens) {
  return model.long && promptTokens > model.long.threshold ? { ...model.long, tier: 'long' } : { input: model.input, cached_input: model.cached_input, output: model.output, tier: 'standard' };
}

/**
 * Cost of one request.
 * inputTokens: prompt tokens; outputTokens: completion tokens (incl. reasoning tokens, billed as output);
 * cachedShare: 0..1 share of the prompt served from cache (ignored if the model has no published cached price);
 * batch: apply the provider batch multiplier (e.g. 0.5).
 */
export function requestCost(model, { inputTokens, outputTokens, cachedShare = 0, batchMultiplier = 1 }) {
  for (const [k, v] of Object.entries({ inputTokens, outputTokens })) if (!(v >= 0) || !Number.isFinite(v)) throw new RangeError(`${k} must be ≥ 0`);
  if (!(cachedShare >= 0 && cachedShare <= 1)) throw new RangeError('cachedShare must be between 0 and 1');
  if (!(batchMultiplier > 0 && batchMultiplier <= 1)) throw new RangeError('batchMultiplier must be in (0, 1]');
  const p = tierFor(model, inputTokens);
  const share = p.cached_input == null ? 0 : cachedShare;
  const cached = inputTokens * share;
  const fresh = inputTokens - cached;
  const input = (fresh * p.input + cached * (p.cached_input ?? 0)) / M;
  const output = (outputTokens * p.output) / M;
  return { input: input * batchMultiplier, output: output * batchMultiplier, total: (input + output) * batchMultiplier, tier: p.tier, cachingApplied: share > 0 };
}

/** Monthly cost for `requestsPerDay` over `days` (default 30). */
export function monthlyCost(model, req, requestsPerDay, days = 30) {
  if (!(requestsPerDay >= 0)) throw new RangeError('requestsPerDay must be ≥ 0');
  return requestCost(model, req).total * requestsPerDay * days;
}

/** All models ranked cheapest first for the same workload. */
export function compare(models, req, requestsPerDay, days = 30) {
  return models
    .filter((m) => !(m.context && req.inputTokens + req.outputTokens > m.context))
    .map((m) => ({ model: m, perRequest: requestCost(m, req).total, monthly: monthlyCost(m, req, requestsPerDay, days) }))
    .sort((a, b) => a.perRequest - b.perRequest);
}

/** Rough tokens from text when no tokenizer is available: ~4 characters per token for English. Labelled as an estimate in the UI. */
export function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

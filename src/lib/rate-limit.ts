const hits = new Map<string, number[]>();
const MAX_KEYS = 500;

export function checkRateLimit(
  key: string,
  limit = 25,
  windowMs = 60_000,
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const list = (hits.get(key) || []).filter((ts) => ts > cutoff);

  if (list.length >= limit) {
    const oldest = list[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    hits.set(key, list);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  list.push(now);
  hits.set(key, list);

  if (hits.size > MAX_KEYS) {
    const firstKey = hits.keys().next().value;
    if (firstKey) hits.delete(firstKey);
  }

  return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, limit - list.length) };
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

export interface RateLimiter {
  check(key: string, nowMs?: number): RateLimitResult;
}

const MAX_BUCKETS = 1000;

/**
 * In-memory sliding-window rate limiter per key (e.g. client IP).
 * Note: on serverless platforms (Vercel), state is per warm container instance.
 */
export function createRateLimiter({
  maxAttempts,
  windowMs,
}: {
  maxAttempts: number;
  windowMs: number;
}): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key: string, nowMs = Date.now()): RateLimitResult {
      const cutoff = nowMs - windowMs;
      const recent = (hits.get(key) ?? []).filter((ts) => ts > cutoff);

      if (recent.length >= maxAttempts) {
        const retryAfterMs = Math.max(1_000, recent[0] + windowMs - nowMs);
        hits.set(key, recent);
        return { allowed: false, retryAfterSec: Math.ceil(retryAfterMs / 1000) };
      }

      if (!hits.has(key) && hits.size >= MAX_BUCKETS) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) hits.delete(oldestKey);
      }

      recent.push(nowMs);
      hits.set(key, recent);
      return { allowed: true, retryAfterSec: 0 };
    },
  };
}

export function clientIpFromRequest(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

import "server-only";

/**
 * Small in-memory rate limiter for the auth endpoints.
 *
 * Deliberately simple: a Map in the process. That means the budget is per
 * server instance, so on a multi-instance deploy the effective limit is
 * `limit × instances`. For a single shop's traffic that is fine, and it stops
 * the thing it needs to stop — someone hammering the login form from one
 * machine. Move to Redis (or Vercel KV) if this ever runs at scale.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// Stop the Map growing without bound in a long-lived process
function sweep(now: number) {
  if (buckets.size < 5_000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = {
  ok: boolean;
  /** Seconds until the caller may try again. */
  retryAfter: number;
};

export function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, retryAfter: 0 };
  }

  bucket.count += 1;

  if (bucket.count > limit) {
    return {
      ok: false,
      retryAfter: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  return { ok: true, retryAfter: 0 };
}

/** Clears a key after a successful attempt so honest users aren't punished. */
export function resetRateLimit(key: string) {
  buckets.delete(key);
}

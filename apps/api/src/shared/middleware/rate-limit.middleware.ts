import type { MiddlewareHandler } from "hono";
import type { RedisClient } from "../../infrastructure/cache/redis.client.js";

interface RateLimitOptions {
  /** Redis client for sliding window counters */
  redis: RedisClient;
  /** Key prefix to scope this limiter (e.g. "rl:auth", "rl:api") */
  prefix: string;
  /** Max requests per window */
  limit: number;
  /** Window duration in seconds */
  windowSeconds: number;
  /** Key derivation: defaults to IP, can be set to workspace-scoped */
  keyFn?: (c: Parameters<MiddlewareHandler>[0]) => string;
}

/**
 * Middleware 4: RateLimit
 * Redis-backed sliding window rate limiter.
 *
 * Rate limits per spec §9.4:
 *   Auth (login, register):    10 req/min per IP
 *   Password reset:             3 req/15min per IP
 *   Script generation:         20 req/min per workspace
 *   Video generation:          30 req/min per workspace
 *   General API:              120 req/min per workspace
 */
export const rateLimitMiddleware = (opts: RateLimitOptions): MiddlewareHandler => {
  return async (c, next) => {
    const defaultKeyFn = (ctx: Parameters<MiddlewareHandler>[0]) =>
      ctx.req.header("CF-Connecting-IP") ??
      ctx.req.header("X-Forwarded-For")?.split(",")[0]?.trim() ??
      "unknown";

    const keyFn = opts.keyFn ?? defaultKeyFn;
    const key = `${opts.prefix}:${keyFn(c)}`;
    const now = Date.now();
    const windowMs = opts.windowSeconds * 1000;

    // Sliding window using sorted set
    const pipe = opts.redis.pipeline();
    pipe.zremrangebyscore(key, 0, now - windowMs);
    pipe.zadd(key, now, `${now}-${Math.random()}`);
    pipe.zcard(key);
    pipe.pexpire(key, windowMs);
    const results = await pipe.exec();

    const count = results?.[2]?.[1] as number ?? 0;

    c.header("X-RateLimit-Limit", String(opts.limit));
    c.header("X-RateLimit-Remaining", String(Math.max(0, opts.limit - count)));
    c.header("X-RateLimit-Reset", String(Math.ceil((now + windowMs) / 1000)));

    if (count > opts.limit) {
      return c.json(
        { error: { code: "RATE_LIMITED", message: "Too many requests. Please slow down." } },
        429
      );
    }

    return next();
  };
};

// ── Pre-configured instances ──────────────────────────────────────────────────

export function authRateLimit(redis: RedisClient) {
  return rateLimitMiddleware({ redis, prefix: "rl:auth", limit: 10, windowSeconds: 60 });
}

export function passwordResetRateLimit(redis: RedisClient) {
  return rateLimitMiddleware({ redis, prefix: "rl:pwreset", limit: 3, windowSeconds: 900 });
}

export function scriptGenRateLimit(redis: RedisClient) {
  return rateLimitMiddleware({
    redis, prefix: "rl:scriptgen", limit: 20, windowSeconds: 60,
    keyFn: (c) => c.get("user")?.workspaceId ?? "anon",
  });
}

export function videoGenRateLimit(redis: RedisClient) {
  return rateLimitMiddleware({
    redis, prefix: "rl:videogen", limit: 30, windowSeconds: 60,
    keyFn: (c) => c.get("user")?.workspaceId ?? "anon",
  });
}

export function generalApiRateLimit(redis: RedisClient) {
  return rateLimitMiddleware({
    redis, prefix: "rl:api", limit: 120, windowSeconds: 60,
    keyFn: (c) => c.get("user")?.workspaceId ?? c.req.header("CF-Connecting-IP") ?? "anon",
  });
}

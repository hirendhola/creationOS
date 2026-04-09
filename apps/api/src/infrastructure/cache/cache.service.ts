import type { RedisClient } from "./redis.client.js";

const DEFAULT_TTL = 300; // 5 minutes

/**
 * Typed Redis cache service with standard patterns used across all modules.
 *
 * Key namespaces:
 *   workspace:{id}           – workspace record
 *   user:{id}                – user record
 *   session:{token}          – auth session
 *   actors:catalog           – full actor list (platform-wide)
 *   actors:ws:{wsId}         – workspace-specific custom actors
 *   brand-kit:{wsId}         – brand kit record
 *   subscription:{wsId}      – subscription + credits
 *   script:{id}              – single script
 *   video:{id}               – single video
 *   batch:{id}               – batch job summary
 */
export class CacheService {
  constructor(private readonly redis: RedisClient) {}

  // ─── Core Primitives ───────────────────────────────────────────────────────

  async get<T>(key: string): Promise<T | null> {
    const val = await this.redis.get(key);
    if (!val) return null;
    return JSON.parse(val) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds = DEFAULT_TTL): Promise<void> {
    await this.redis.setex(key, ttlSeconds, JSON.stringify(value));
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    await this.redis.del(...keys);
  }

  async delPattern(pattern: string): Promise<void> {
    const keys = await this.redis.keys(pattern);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  /**
   * Cache-aside pattern: get from cache, else compute+store.
   */
  async remember<T>(key: string, ttlSeconds: number, fn: () => Promise<T>): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;
    const value = await fn();
    await this.set(key, value, ttlSeconds);
    return value;
  }

  // ─── Typed Key Builders ────────────────────────────────────────────────────

  static keys = {
    workspace: (id: string) => `workspace:${id}`,
    user: (id: string) => `user:${id}`,
    session: (token: string) => `session:${token}`,
    actorsCatalog: () => `actors:catalog`,
    actorsWorkspace: (wsId: string) => `actors:ws:${wsId}`,
    brandKit: (wsId: string) => `brand-kit:${wsId}`,
    subscription: (wsId: string) => `subscription:${wsId}`,
    credits: (wsId: string) => `credits:${wsId}`,
    script: (id: string) => `script:${id}`,
    video: (id: string) => `video:${id}`,
    batchJob: (id: string) => `batch:${id}`,
    insights: (wsId: string) => `insights:${wsId}`,
  } as const;

  // ─── Invalidation Helpers ──────────────────────────────────────────────────

  async invalidateWorkspace(workspaceId: string): Promise<void> {
    await this.del(
      CacheService.keys.workspace(workspaceId),
      CacheService.keys.brandKit(workspaceId),
      CacheService.keys.subscription(workspaceId),
      CacheService.keys.credits(workspaceId),
      CacheService.keys.actorsWorkspace(workspaceId),
      CacheService.keys.insights(workspaceId),
    );
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.del(CacheService.keys.user(userId));
  }

  async invalidateVideo(videoId: string): Promise<void> {
    await this.del(CacheService.keys.video(videoId));
  }

  async invalidateActorCatalog(): Promise<void> {
    await this.del(CacheService.keys.actorsCatalog());
  }
}

export function createCacheService(redis: RedisClient): CacheService {
  return new CacheService(redis);
}

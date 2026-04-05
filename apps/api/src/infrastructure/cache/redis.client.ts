import type { Env } from "@repo/config";
// ioredis v5 exports Redis as both a class and default export
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { default: Redis } = require("ioredis") as typeof import("ioredis");

type RedisInstance = import("ioredis").Redis;

let client: RedisInstance | undefined;

/**
 * Creates a singleton IORedis client.
 * Used by: BullMQ (queues), session store, rate limiter, cache layer.
 * Injected via DI — never instantiate directly in application code.
 */
export function createRedisClient(env: Pick<Env, "REDIS_URL">): RedisInstance {
  if (client) return client;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null, // required for BullMQ
    enableReadyCheck: false,
    lazyConnect: false,
  }) as RedisInstance;

  client.on("error", (err: Error) => {
    console.error("[Redis] Connection error:", err);
  });

  return client;
}

export type RedisClient = RedisInstance;

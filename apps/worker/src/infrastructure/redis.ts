import { Redis } from "ioredis";
import type { Env } from "@repo/config";

export type { Redis };

export function createRedisConnection(env: Env): Redis {
  const url = new URL(env.REDIS_URL);
  return new Redis({
    host: url.hostname,
    port: parseInt(url.port || "6379"),
    password: url.password || undefined,
    tls: env.REDIS_URL.startsWith("rediss://") ? {} : undefined,
    maxRetriesPerRequest: null, // Required by BullMQ
    enableReadyCheck: false,
  });
}

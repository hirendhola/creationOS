import "reflect-metadata";
import { container } from "tsyringe";
import type { Env } from "@repo/config";
import type { Logger } from "@repo/logger";
import { createRedisConnection } from "./infrastructure/redis.js";
import { createPrismaClient } from "./infrastructure/prisma.js";
import { WORKER_TOKENS } from "./shared/tokens.js";

export function createWorkerContainer(env: Env, logger: Logger) {
  const prisma = createPrismaClient();
  container.registerInstance(WORKER_TOKENS.PrismaClient, prisma);

  const redis = createRedisConnection(env);
  container.registerInstance(WORKER_TOKENS.Redis, redis);
  container.registerInstance(WORKER_TOKENS.Env, env);
  container.registerInstance(WORKER_TOKENS.Logger, logger);

  return container;
}

import type { DependencyContainer } from "tsyringe";
import type { Env } from "@repo/config";
import type { Logger } from "@repo/logger";
import type { PrismaClient } from "@prisma/client";
import type { Redis } from "ioredis";
import { WORKER_TOKENS } from "../shared/tokens.js";
import { createVideoGenerationProcessor } from "./video-generation.processor.js";
import { createEmailProcessor } from "./email.processor.js";
import { createActorCatalogSyncProcessor } from "./actor-catalog-sync.processor.js";
import { createMetaSyncProcessor } from "./meta-sync.processor.js";
import { createExportRenderProcessor } from "./export-render.processor.js";
import {
  createCaptionGenerationProcessor,
  createBatchZipProcessor,
} from "./other.processors.js";

export function startProcessors(
  container: DependencyContainer,
  env: Env,
  logger: Logger,
): void {
  const prisma = container.resolve<PrismaClient>(WORKER_TOKENS.PrismaClient);
  const redis = container.resolve<Redis>(WORKER_TOKENS.Redis);

  const deps = { redis, prisma, env, logger };

  const workers = [
    createVideoGenerationProcessor(deps),
    createEmailProcessor(deps),
    createActorCatalogSyncProcessor(deps),
    createMetaSyncProcessor(deps),
    createExportRenderProcessor(deps),
    createCaptionGenerationProcessor(deps),
    createBatchZipProcessor(deps),
  ];

  logger.info({ count: workers.length }, "All processors started");

  // Graceful shutdown — close all workers
  const shutdown = async () => {
    logger.info("Closing all workers gracefully...");
    await Promise.all(workers.map((w) => w.close()));
    logger.info("All workers closed.");
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

import "reflect-metadata";
import { container } from "tsyringe";
import type { Env } from "@repo/config";
import type { Logger } from "@repo/logger";
import { TOKENS } from "./shared/tokens.js";

// ── Infrastructure ────────────────────────────────────────────────────────────
import { createPrismaClient } from "./infrastructure/database/prisma.client.js";
import { createRedisClient } from "./infrastructure/cache/redis.client.js";
import { R2StorageClient } from "./infrastructure/storage/r2.client.js";
import { InProcessEventBus } from "./infrastructure/event-bus/event-bus.js";
import { ClaudeClient } from "./infrastructure/ai/claude.client.js";
import { HeyGenClient } from "./infrastructure/ai/heygen.client.js";
import { MetaAdsClient } from "./infrastructure/meta/meta-ads.client.js";
import { ResendEmailClient } from "./infrastructure/email/resend.client.js";
import { createStripeClient } from "./infrastructure/billing/stripe.client.js";
import { createQueues } from "./infrastructure/queue/queues.js";

/**
 * DI Composition Root
 *
 * This is the ONLY place in the codebase where concrete implementations are
 * bound to their interface tokens. Everything else depends on abstractions.
 *
 * Per spec §3.1:
 *  - Infrastructure: Singleton scope
 *  - Repositories: Singleton scope
 *  - External ports: Singleton scope
 *  - Event bus: Singleton scope
 *  - Command/Query handlers: Transient scope (created fresh per call)
 *  - Routers: Singleton scope
 */
export function buildContainer(env: Env, logger: Logger) {
  // ── Infrastructure — Singleton ─────────────────────────────────────────────

  const prisma = createPrismaClient();
  container.registerInstance(TOKENS.PrismaClient, prisma);

  const redis = createRedisClient(env);
  container.registerInstance(TOKENS.RedisClient, redis);

  const r2 = new R2StorageClient(env);
  container.registerInstance(TOKENS.R2Client, r2);

  // ── AI Clients — Singleton ─────────────────────────────────────────────────

  const claude = new ClaudeClient(env);
  container.registerInstance(TOKENS.ClaudeClient, claude);

  const heygen = new HeyGenClient(env);
  container.registerInstance(TOKENS.HeyGenClient, heygen);

  const metaAds = new MetaAdsClient(env);
  container.registerInstance(TOKENS.MetaAdsClient, metaAds);

  const resend = new ResendEmailClient(env);
  container.registerInstance(TOKENS.ResendClient, resend);

  const stripe = createStripeClient(env);
  container.registerInstance(TOKENS.StripeClient, stripe);

  // ── Event Bus — Singleton ─────────────────────────────────────────────────

  const eventBus = new InProcessEventBus(logger);
  container.registerInstance(TOKENS.EventBus, eventBus);

  // ── BullMQ Queues — Singleton ─────────────────────────────────────────────

  const queues = createQueues({
    host: new URL(env.REDIS_URL).hostname,
    port: parseInt(new URL(env.REDIS_URL).port || "6379"),
    password: new URL(env.REDIS_URL).password || undefined,
    tls: env.REDIS_URL.startsWith("rediss://") ? {} : undefined,
  });

  container.registerInstance(TOKENS.VideoGenerationQueue, queues.videoGeneration);
  container.registerInstance(TOKENS.ExportRenderQueue, queues.exportRender);
  container.registerInstance(TOKENS.CaptionGenerationQueue, queues.captionGeneration);
  container.registerInstance(TOKENS.MetaSyncQueue, queues.metaSync);
  container.registerInstance(TOKENS.ActorCatalogSyncQueue, queues.actorCatalogSync);
  container.registerInstance(TOKENS.BatchExportZipQueue, queues.batchExportZip);
  container.registerInstance(TOKENS.EmailQueue, queues.email);

  // ── Repositories + Domain Ports will be registered here in later phases ───
  // Example pattern (filled in Phase 3+):
  //
  // import { PrismaUserRepository } from './modules/auth/infrastructure/prisma-user.repository.js';
  // container.registerSingleton<IUserRepository>(TOKENS.UserRepository, PrismaUserRepository);
  //
  // import { HeyGenVideoGenerator } from './modules/video/infrastructure/heygen-video-generator.js';
  // container.registerSingleton<IVideoGenerator>(TOKENS.VideoGenerator, HeyGenVideoGenerator);

  return container;
}

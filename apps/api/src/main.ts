import "reflect-metadata"; // Must be first — required by Tsyringe
import { env } from "@repo/config";
import { createLogger } from "@repo/logger";
import { createPrismaClient } from "./infrastructure/database/prisma.client.js";
import { createRedisClient } from "./infrastructure/cache/redis.client.js";
import { createServer } from "./server.js";
import { buildContainer } from "./container.js";
import { createQueues } from "./infrastructure/queue/queues.js";

// ── Phase 3-7 Routers ─────────────────────────────────────────────────────────
import { createAuthRouter } from "./modules/auth/presentation/auth.router.js";
import { createWorkspaceRouter } from "./modules/workspace/presentation/workspace.router.js";
import { createCampaignRouter } from "./modules/campaign/presentation/campaign.router.js";
import { createScriptRouter } from "./modules/script/presentation/script.router.js";
import { createActorRouter } from "./modules/actor/presentation/actor.router.js";
import { createVideoRouter } from "./modules/video/presentation/video.router.js";
import { createBatchRouter } from "./modules/batch/presentation/batch.router.js";
import { createEditorRouter } from "./modules/editor/presentation/editor.router.js";
import { createAnalyticsRouter } from "./modules/analytics/presentation/analytics.router.js";
import { createBillingRouter } from "./modules/billing/presentation/billing.router.js";
import { createNotificationRouter } from "./modules/notification/presentation/notification.router.js";
import { createBrandKitRouter } from "./modules/brand-kit/presentation/brand-kit.router.js";

const logger = createLogger({ name: "api" });

async function bootstrap(): Promise<void> {
  logger.info("🚀 Starting Performance Creative OS API...");

  // ── Infrastructure ──────────────────────────────────────────────────────────
  const prisma = createPrismaClient();
  const redis = createRedisClient(env);

  // ── DI Container ───────────────────────────────────────────────────────────
  buildContainer(env, logger);

  // ── Readiness checks ───────────────────────────────────────────────────────
  try {
    await prisma.$connect();
    logger.info("✅ Database connected");
  } catch (err) {
    logger.error({ err }, "❌ Failed to connect to database");
    process.exit(1);
  }

  try {
    await redis.ping();
    logger.info("✅ Redis connected");
  } catch (err) {
    logger.error({ err }, "❌ Failed to connect to Redis");
    process.exit(1);
  }

  // ── BullMQ Queues (producers, used for metrics) ────────────────────────────
  const queues = createQueues(redis);
  const queueList = Object.values(queues);

  // ── Shared router deps ─────────────────────────────────────────────────────
  const routerDeps = { env, redis };

  // ── Build Hono app with all 12 module routers ──────────────────────────────
  const app = createServer({
    logger,
    env,
    routers: [
      { prefix: "/auth",          router: createAuthRouter(routerDeps) },
      { prefix: "/workspaces",    router: createWorkspaceRouter(routerDeps) },
      { prefix: "/campaigns",     router: createCampaignRouter(routerDeps) },
      { prefix: "/scripts",       router: createScriptRouter(routerDeps) },
      { prefix: "/actors",        router: createActorRouter(routerDeps) },
      { prefix: "/videos",        router: createVideoRouter(routerDeps) },
      { prefix: "/batch",         router: createBatchRouter(routerDeps) },
      { prefix: "/editor",        router: createEditorRouter(routerDeps) },
      { prefix: "/analytics",     router: createAnalyticsRouter(routerDeps) },
      { prefix: "/billing",       router: createBillingRouter(routerDeps) },
      { prefix: "/notifications", router: createNotificationRouter(routerDeps) },
      { prefix: "/brand-kit",     router: createBrandKitRouter(routerDeps) },
    ],
  });

  // ── /health/ready — checks DB + Redis ─────────────────────────────────────
  app.get("/health/ready", async (c) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      await redis.ping();
      return c.json({ status: "ready", database: "ok", redis: "ok" });
    } catch (err) {
      logger.error({ err }, "Health check failed");
      return c.json({ status: "not_ready", error: String(err) }, 503);
    }
  });

  // ── /metrics — queue depths + process stats ────────────────────────────────
  app.get("/metrics", async (c) => {
    const queueStats = await Promise.all(
      queueList.map(async (q) => {
        const [waiting, active, failed, completed] = await Promise.all([
          q.getWaitingCount(),
          q.getActiveCount(),
          q.getFailedCount(),
          q.getCompletedCount(),
        ]);
        return { name: q.name, waiting, active, failed, completed };
      }),
    );

    return c.json({
      uptime: Math.floor(process.uptime()),
      memoryMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
      queues: queueStats,
    });
  });

  // ── Start server ───────────────────────────────────────────────────────────
  const port = env.PORT;
  const server = Bun.serve({ port, fetch: app.fetch });

  logger.info(`✅ API server running on http://localhost:${port}`);
  logger.info(`   → Health:  http://localhost:${port}/health/ready`);
  logger.info(`   → Metrics: http://localhost:${port}/metrics`);
  logger.info(`   → Mode:    ${env.NODE_ENV}`);
  logger.info(`   → Modules: 12 routers mounted`);

  // ── Graceful shutdown ──────────────────────────────────────────────────────
  const shutdown = async (signal: string) => {
    logger.info(`[${signal}] Shutting down gracefully...`);
    server.stop(true);
    await Promise.all(queueList.map((q) => q.close()));
    await prisma.$disconnect();
    redis.disconnect();
    logger.info("Shutdown complete.");
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap().catch((err) => {
  console.error("Fatal error during bootstrap:", err);
  process.exit(1);
});

import "reflect-metadata"; // Must be first — required by Tsyringe
import { env } from "@repo/config";
import { createLogger } from "@repo/logger";
import { createPrismaClient } from "./infrastructure/database/prisma.client.js";
import { createRedisClient } from "./infrastructure/cache/redis.client.js";
import { createServer } from "./server.js";

const logger = createLogger({ name: "api" });

async function bootstrap(): Promise<void> {
  logger.info("🚀 Starting Performance Creative OS API...");

  // ── Infrastructure ─────────────────────────────────────────────────────────
  const prisma = createPrismaClient();
  const redis = createRedisClient(env);

  // ── Readiness check ────────────────────────────────────────────────────────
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

  // ── Build Hono app ─────────────────────────────────────────────────────────
  const app = createServer({ logger, env });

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

  // ── Start server ──────────────────────────────────────────────────────────
  const port = env.PORT;

  const server = Bun.serve({
    port,
    fetch: app.fetch,
  });

  logger.info(`✅ API server running on http://localhost:${port}`);
  logger.info(`   → Health: http://localhost:${port}/health/ready`);
  logger.info(`   → Mode:   ${env.NODE_ENV}`);

  // ── Graceful shutdown ─────────────────────────────────────────────────────
  const shutdown = async (signal: string) => {
    logger.info(`[${signal}] Shutting down gracefully...`);
    server.stop(true);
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

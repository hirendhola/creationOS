import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { bodyLimit } from "hono/body-limit";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { requestIdMiddleware } from "./shared/middleware/request-id.middleware.js";
import { loggerMiddleware } from "./shared/middleware/logger.middleware.js";
import { errorHandlerMiddleware } from "./shared/middleware/error-handler.middleware.js";
import type { AppContextVariables } from "./shared/types/context.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyHono = Hono<any, any, any>;

interface ServerOptions {
  logger: Logger;
  env: Env;
  // Routers will be injected here as they are built in later phases
  routers?: Array<{ prefix: string; router: AnyHono }>;
}

/**
 * Hono app factory.
 * Receives all dependencies as parameters — never imports them directly.
 * This makes the server fully testable: pass in mocks for any dep.
 *
 * Middleware stack (in order, per spec §6.2):
 *  1. RequestId
 *  2. Logger
 *  3. CORS
 *  4. RateLimit (applied per-route-group, not globally)
 *  5. Auth (applied per-route, not globally)
 *  6. WorkspaceResolver (applied per-route)
 *  7. PlanGuard (applied per-route)
 *  8. QuotaGuard (applied per-route)
 *  9. ErrorHandler (catch-all)
 */
export function createServer(opts: ServerOptions): Hono<{ Variables: AppContextVariables }> {
  const app = new Hono<{ Variables: AppContextVariables }>();

  // ── 1. Request ID ─────────────────────────────────────────────────────────
  app.use("*", requestIdMiddleware());

  // ── 2. Logger ─────────────────────────────────────────────────────────────
  app.use("*", loggerMiddleware(opts.logger));

  // ── 3. CORS ───────────────────────────────────────────────────────────────
  const origins = opts.env.CORS_ORIGINS.split(",").map((o) => o.trim());
  app.use(
    "*",
    cors({
      origin: opts.env.NODE_ENV === "development" ? "*" : origins,
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
      exposeHeaders: ["X-Request-Id", "X-RateLimit-Limit", "X-RateLimit-Remaining"],
      credentials: true,
      maxAge: 600,
    })
  );

  // ── 4. Security Headers (C2) ────────────────────────────────────────────
  app.use("*", secureHeaders({
    xFrameOptions: "DENY",
    xContentTypeOptions: "nosniff",
    referrerPolicy: "strict-origin-when-cross-origin",
    strictTransportSecurity: opts.env.NODE_ENV === "production"
      ? "max-age=31536000; includeSubDomains"
      : false,
    xDnsPrefetchControl: "off",
  }));

  // ── 5. Body Size Limit — 128KB global (C3) ─────────────────────────────
  app.use(
    "*",
    bodyLimit({
      maxSize: 128 * 1024, // 128KB
      onError: (c) =>
        c.json(
          { error: { code: "PAYLOAD_TOO_LARGE", message: "Request body exceeds 128KB limit." } },
          413,
        ),
    }),
  );

  // ── 9. Error Handler (registered early, catches errors from all routes) ──
  app.use("*", errorHandlerMiddleware(opts.logger));

  // ── Health Routes ─────────────────────────────────────────────────────────
  app.get("/health", (c) =>
    c.json({
      status: "ok",
      version: process.env["npm_package_version"] ?? "1.0.0",
      uptime: Math.floor(process.uptime()),
    })
  );

  app.get("/health/live", (c) => c.json({ status: "alive" }));

  // /health/ready is registered in main.ts where DB and Redis are available

  // ── V1 API Routes ─────────────────────────────────────────────────────────
  const v1 = new Hono<{ Variables: AppContextVariables }>();

  // Mount injected routers
  for (const { prefix, router } of opts.routers ?? []) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    v1.route(prefix, router as Hono<{ Variables: AppContextVariables }>);
  }

  app.route("/api/v1", v1);

  // ── 404 fallback ──────────────────────────────────────────────────────────
  app.notFound((c) =>
    c.json(
      { error: { code: "RESOURCE_NOT_FOUND", message: `Route ${c.req.method} ${c.req.path} not found.` } },
      404
    )
  );

  return app;
}

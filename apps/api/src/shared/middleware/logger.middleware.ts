import type { MiddlewareHandler } from "hono";
import type { Logger } from "@repo/logger";

/**
 * Middleware 2: Logger
 * Logs incoming request (method, path, requestId) and outgoing response
 * (status, duration). Uses structured Pino JSON logging.
 */
export const loggerMiddleware = (logger: Logger): MiddlewareHandler => {
  return async (c, next) => {
    const start = Date.now();
    const requestId = c.get("requestId");

    logger.info(
      { requestId, method: c.req.method, path: c.req.path },
      `→ ${c.req.method} ${c.req.path}`
    );

    await next();

    const duration = Date.now() - start;
    const level = c.res.status >= 500 ? "error" : c.res.status >= 400 ? "warn" : "info";

    if (duration > 500) {
      logger.warn(
        { requestId, status: c.res.status, durationMs: duration, path: c.req.path },
        `[SLOW] ${c.req.method} ${c.req.path} ${c.res.status} — ${duration}ms`
      );
    } else {
      logger[level](
        { requestId, status: c.res.status, durationMs: duration },
        `← ${c.req.method} ${c.req.path} ${c.res.status} (${duration}ms)`
      );
    }
  };
};

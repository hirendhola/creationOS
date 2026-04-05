import type { MiddlewareHandler } from "hono";
import { randomUUID } from "crypto";

/**
 * Middleware 1: RequestId
 * Generates a unique requestId (UUID) for every incoming request.
 * Attaches to Hono context and adds X-Request-Id response header.
 * All log lines within a request should include this ID.
 */
export const requestIdMiddleware = (): MiddlewareHandler => {
  return async (c, next) => {
    const requestId =
      (c.req.header("X-Request-Id") as string | undefined) ?? randomUUID();
    c.set("requestId", requestId);
    await next();
    c.header("X-Request-Id", requestId);
  };
};

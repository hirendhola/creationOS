import type { MiddlewareHandler } from "hono";
import {
  DomainError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  QuotaExceededError,
  PlanRestrictedError,
  ValidationError,
  ConflictError,
  ExternalServiceError,
} from "@repo/errors";
import type { Logger } from "@repo/logger";

/**
 * Error handler middleware — must be the last middleware registered.
 *
 * Maps domain errors to HTTP status codes per spec §6.3.
 * Never leaks stack traces in production.
 */
export const errorHandlerMiddleware = (logger: Logger): MiddlewareHandler => {
  return async (c, next) => {
    try {
      await next();
    } catch (err) {
      const requestId = c.get("requestId");
      const isDev = process.env["NODE_ENV"] !== "production";

      if (err instanceof DomainError) {
        const status = getHttpStatus(err);

        if (status >= 500) {
          logger.error(
            { requestId, code: err.code, error: err.message, context: err.context, stack: err.stack },
            `[Error] ${err.code}: ${err.message}`
          );
        } else {
          logger.warn(
            { requestId, code: err.code, error: err.message },
            `[DomainError] ${err.code}: ${err.message}`
          );
        }

        return c.json(
          {
            error: {
              code: err.code,
              message: err.message,
              ...(err instanceof ValidationError && err.fields
                ? { fields: err.fields }
                : {}),
              ...(isDev ? { stack: err.stack } : {}),
            },
          },
          status as 400
        );
      }

      // Unknown / unexpected error
      logger.error(
        { requestId, error: String(err), stack: err instanceof Error ? err.stack : undefined },
        "[Error] Unhandled exception"
      );

      return c.json(
        {
          error: {
            code: "INTERNAL_ERROR",
            message: "An unexpected error occurred.",
            ...(isDev && err instanceof Error ? { stack: err.stack } : {}),
          },
        },
        500
      );
    }
  };
};

function getHttpStatus(err: DomainError): number {
  if (err instanceof NotFoundError) return 404;
  if (err instanceof UnauthorizedError) return 401;
  if (err instanceof ForbiddenError) return 403;
  if (err instanceof QuotaExceededError) return 402;
  if (err instanceof PlanRestrictedError) return 403;
  if (err instanceof ValidationError) return 422;
  if (err instanceof ConflictError) return 409;
  if (err instanceof ExternalServiceError) return 502;
  return 500;
}

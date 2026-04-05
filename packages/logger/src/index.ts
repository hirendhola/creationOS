import pino from "pino";

/**
 * Context fields that can be attached to any log entry.
 * All are optional — attach only what is available at the call site.
 */
export interface LogContext {
  requestId?: string;
  workspaceId?: string;
  userId?: string;
  [key: string]: unknown;
}

/**
 * Creates a root Pino logger with structured JSON output.
 * In development, uses pino-pretty for readable output.
 *
 * Configuration:
 *  - All log lines include: timestamp, level, message
 *  - Context fields (requestId, workspaceId, userId) are injected per-request
 *  - No console.log anywhere in production code (enforced by ESLint)
 *
 * Log level conventions (from spec §8.2):
 *  - info:  request received/completed, job started/completed, domain event published
 *  - warn:  quota >80%, retry attempt, slow query (>500ms), external API degraded
 *  - error: unhandled exception, external API failure, job exhausted retries
 */
export function createLogger(options?: { name?: string }) {
  const isDev = process.env["NODE_ENV"] !== "production";

  return pino({
    name: options?.name ?? "creation-os",
    level: isDev ? "debug" : "info",
    ...(isDev
      ? {
          transport: {
            target: "pino-pretty",
            options: {
              colorize: true,
              translateTime: "HH:MM:ss.l",
              ignore: "pid,hostname",
            },
          },
        }
      : {}),
    formatters: {
      level(label) {
        return { level: label };
      },
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    base: undefined, // removes default pid/hostname fields in prod
  });
}

/** Root application logger. Import this in main.ts and pass it around via DI. */
export const logger = createLogger();

export type Logger = ReturnType<typeof createLogger>;

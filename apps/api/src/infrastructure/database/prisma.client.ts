import { PrismaClient } from "@prisma/client";

let client: PrismaClient | undefined;

/**
 * Singleton PrismaClient instance.
 * Created once and reused across the application.
 * Injected via DI — never instantiate PrismaClient directly in production code.
 */
export function createPrismaClient(): PrismaClient {
  if (client) return client;

  client = new PrismaClient({
    log:
      process.env["NODE_ENV"] === "development"
        ? ["query", "warn", "error"]
        : ["warn", "error"],
  });

  return client;
}

export { PrismaClient };

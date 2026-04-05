import { defineConfig } from "prisma/config";

/**
 * Prisma 6+ configuration file.
 * The database URL is sourced from the environment — never hardcoded.
 * This file is the Prisma 6 equivalent of the old `datasource url = env(...)` in schema.prisma.
 */
export default defineConfig({
  earlyAccess: true,
  schema: "./prisma/schema.prisma",
  migrate: {
    async adapter() {
      const { PrismaNeon } = await import("@prisma/adapter-neon");
      const { neonConfig, Pool } = await import("@neondatabase/serverless");
      const ws = await import("ws");

      neonConfig.webSocketConstructor = ws.default;

      const pool = new Pool({
        connectionString: process.env["DATABASE_URL"],
      });

      return new PrismaNeon(pool);
    },
  },
});

import { defineConfig } from "prisma/config";

/**
 * Prisma 6 configuration file.
 *
 * DATABASE_URL must be set in the environment before running:
 *   prisma migrate dev
 *   prisma migrate deploy
 *   prisma generate
 *
 * The Neon adapter is wired at runtime in prisma.client.ts (not here).
 * This file only tells the CLI where the schema lives.
 */
export default defineConfig({
  schema: "./prisma/schema.prisma",
});

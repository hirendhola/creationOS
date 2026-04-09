import { PrismaClient } from "@prisma/client";

let client: PrismaClient | null = null;

export function createPrismaClient(): PrismaClient {
  if (!client) {
    client = new PrismaClient({
      log: process.env["NODE_ENV"] === "development"
        ? ["query", "warn", "error"]
        : ["warn", "error"],
    });
  }
  return client;
}

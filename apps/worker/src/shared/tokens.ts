export const WORKER_TOKENS = {
  PrismaClient: Symbol("PrismaClient"),
  Redis: Symbol("Redis"),
  Env: Symbol("Env"),
  Logger: Symbol("Logger"),
} as const;

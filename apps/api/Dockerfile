# ── Performance Creative OS API — Dockerfile ─────────────────────────────────
# Multi-stage Bun image for minimal production size.
# ─────────────────────────────────────────────────────────────────────────────

FROM oven/bun:1.1-alpine AS base
WORKDIR /app

# Dependencies stage
FROM base AS deps
COPY package.json bun.lock* ./
COPY apps/api/package.json ./apps/api/
COPY packages/config/package.json ./packages/config/
COPY packages/errors/package.json ./packages/errors/
COPY packages/events/package.json ./packages/events/
COPY packages/logger/package.json ./packages/logger/
COPY packages/types/package.json ./packages/types/
RUN bun install --frozen-lockfile --production

# Build stage
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN cd apps/api && bunx prisma generate

# Runtime stage
FROM oven/bun:1.1-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api ./apps/api
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["bun", "run", "apps/api/src/main.ts"]

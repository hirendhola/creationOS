import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  GetPerformanceDataHandler, GetInsightsHandler,
  MarkInsightReadHandler, GenerateInsightHandler,
} from "../application/analytics.handlers.js";
import { InsightType } from "@repo/types";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

export function createAnalyticsRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
  const router = new Hono<{ Variables: AppContextVariables }>();

  const auth = authMiddleware({
    jwtPublicKey: deps.env.JWT_PUBLIC_KEY,
    logger: undefined as never,
    apiKeyLookup: async (keyHash) => {
      const users = container.resolve<IUserRepository>(TOKENS.UserRepository);
      const key = await users.findApiKeyByHash(keyHash);
      if (!key || key.deletedAt) return null;
      return {
        userId: key.userId, workspaceId: key.workspaceId, email: "",
        plan: "FREE" as import("@repo/types").WorkspacePlan,
        role: "EDITOR" as import("@repo/types").WorkspaceMemberRole,
        apiKeyScopes: key.scopes, isApiKey: true,
      };
    },
  });

  const wid = (c: Parameters<typeof auth>[0]) => c.get("user").workspaceId;

  // GET /analytics/performance
  router.get("/performance", auth, zValidator("query", z.object({
    campaignId: z.string().uuid().optional(),
    videoId: z.string().uuid().optional(),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })), async (c) => {
    const h = container.resolve(GetPerformanceDataHandler);
    return c.json({ data: await h.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  // GET /analytics/insights
  router.get("/insights", auth, zValidator("query", z.object({
    type: z.nativeEnum(InsightType).optional(),
    unreadOnly: z.coerce.boolean().optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })), async (c) => {
    const h = container.resolve(GetInsightsHandler);
    return c.json({ insights: await h.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  // POST /analytics/insights/generate
  router.post("/insights/generate", auth, zValidator("json", z.object({
    type: z.nativeEnum(InsightType),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })), async (c) => {
    const h = container.resolve(GenerateInsightHandler);
    return c.json(await h.execute({ workspaceId: wid(c), ...c.req.valid("json") }), 201);
  });

  // PATCH /analytics/insights/:id/read
  router.patch("/insights/:id/read", auth, async (c) => {
    const h = container.resolve(MarkInsightReadHandler);
    return c.json(await h.execute({ insightId: c.req.param("id"), workspaceId: wid(c) }));
  });

  return router;
}

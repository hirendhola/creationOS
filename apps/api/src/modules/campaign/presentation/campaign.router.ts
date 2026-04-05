import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  CreateCampaignHandler,
  UpdateCampaignHandler,
  LaunchCampaignHandler,
  PauseCampaignHandler,
  ArchiveCampaignHandler,
  DeleteCampaignHandler,
} from "../application/commands/campaign.handlers.js";
import {
  GetCampaignHandler,
  ListCampaignsHandler,
} from "../application/queries/campaign.queries.js";
import { CampaignStatus, CampaignGoal } from "@repo/types";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

const createSchema = z.object({
  name: z.string().min(1).max(200),
  objective: z.nativeEnum(CampaignGoal),
  adAccountId: z.string().optional(),
  dailyBudget: z.number().positive().optional(),
  totalBudget: z.number().positive().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  targetAudience: z.record(z.unknown()).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  objective: z.nativeEnum(CampaignGoal).optional(),
  targetAudience: z.record(z.unknown()).optional(),
  dailyBudget: z.number().positive().nullable().optional(),
  totalBudget: z.number().positive().nullable().optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
});

const listSchema = z.object({
  status: z.nativeEnum(CampaignStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

// ─── Router Factory ───────────────────────────────────────────────────────────

export function createCampaignRouter(deps: {
  env: Env;
  redis: RedisClient;
}): Hono<{ Variables: AppContextVariables }> {
  const router = new Hono<{ Variables: AppContextVariables }>();

  const auth = authMiddleware({
    jwtPublicKey: deps.env.JWT_PUBLIC_KEY,
    logger: undefined as never,
    apiKeyLookup: async (keyHash) => {
      const users = container.resolve<IUserRepository>(TOKENS.UserRepository);
      const key = await users.findApiKeyByHash(keyHash);
      if (!key || key.deletedAt) return null;
      return {
        userId: key.userId,
        workspaceId: key.workspaceId,
        email: "",
        plan: "FREE" as import("@repo/types").WorkspacePlan,
        role: "EDITOR" as import("@repo/types").WorkspaceMemberRole,
        apiKeyScopes: key.scopes,
        isApiKey: true,
      };
    },
  });

  const getWorkspaceId = (c: Parameters<typeof auth>[0]) => c.get("user").workspaceId;

  // ── GET /campaigns ─────────────────────────────────────────────────────────
  router.get("/", auth, zValidator("query", listSchema), async (c) => {
    const handler = container.resolve(ListCampaignsHandler);
    const query = c.req.valid("query");
    const campaigns = await handler.execute({
      workspaceId: getWorkspaceId(c),
      ...query,
    });
    return c.json({ campaigns });
  });

  // ── POST /campaigns ────────────────────────────────────────────────────────
  router.post("/", auth, zValidator("json", createSchema), async (c) => {
    const handler = container.resolve(CreateCampaignHandler);
    const body = c.req.valid("json");
    const campaign = await handler.execute({
      workspaceId: getWorkspaceId(c),
      ...body,
      startDate: body.startDate ? new Date(body.startDate) : undefined,
      endDate: body.endDate ? new Date(body.endDate) : undefined,
    });
    return c.json(campaign, 201);
  });

  // ── GET /campaigns/:id ─────────────────────────────────────────────────────
  router.get("/:id", auth, async (c) => {
    const handler = container.resolve(GetCampaignHandler);
    const campaign = await handler.execute({
      campaignId: c.req.param("id"),
      workspaceId: getWorkspaceId(c),
    });
    return c.json(campaign);
  });

  // ── PATCH /campaigns/:id ───────────────────────────────────────────────────
  router.patch("/:id", auth, zValidator("json", updateSchema), async (c) => {
    const handler = container.resolve(UpdateCampaignHandler);
    const body = c.req.valid("json");
    const campaign = await handler.execute({
      campaignId: c.req.param("id"),
      workspaceId: getWorkspaceId(c),
      ...body,
      startDate: body.startDate !== undefined
        ? (body.startDate ? new Date(body.startDate) : null)
        : undefined,
      endDate: body.endDate !== undefined
        ? (body.endDate ? new Date(body.endDate) : null)
        : undefined,
    });
    return c.json(campaign);
  });

  // ── DELETE /campaigns/:id ──────────────────────────────────────────────────
  router.delete("/:id", auth, async (c) => {
    const handler = container.resolve(DeleteCampaignHandler);
    await handler.execute({
      campaignId: c.req.param("id"),
      workspaceId: getWorkspaceId(c),
    });
    return c.json({ success: true });
  });

  // ── POST /campaigns/:id/launch ─────────────────────────────────────────────
  router.post("/:id/launch", auth, async (c) => {
    const handler = container.resolve(LaunchCampaignHandler);
    const campaign = await handler.execute({
      campaignId: c.req.param("id"),
      workspaceId: getWorkspaceId(c),
    });
    return c.json(campaign);
  });

  // ── POST /campaigns/:id/pause ──────────────────────────────────────────────
  router.post("/:id/pause", auth, async (c) => {
    const handler = container.resolve(PauseCampaignHandler);
    const campaign = await handler.execute({
      campaignId: c.req.param("id"),
      workspaceId: getWorkspaceId(c),
    });
    return c.json(campaign);
  });

  // ── POST /campaigns/:id/archive ────────────────────────────────────────────
  router.post("/:id/archive", auth, async (c) => {
    const handler = container.resolve(ArchiveCampaignHandler);
    const campaign = await handler.execute({
      campaignId: c.req.param("id"),
      workspaceId: getWorkspaceId(c),
    });
    return c.json(campaign);
  });

  return router;
}

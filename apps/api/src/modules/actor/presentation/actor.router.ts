import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  SyncActorCatalogHandler,
  CreateCustomActorHandler,
  DeleteActorHandler,
} from "../application/commands/actor.handlers.js";
import { GetActorHandler, ListActorsHandler } from "../application/queries/actor.queries.js";
import { ActorProviderType, ActorGender, ActorAgeGroup, ActorVibe, ActorSetting } from "@repo/types";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const createCustomSchema = z.object({
  name: z.string().min(1).max(200),
  providerType: z.nativeEnum(ActorProviderType),
  providerId: z.string().min(1),
  thumbnailUrl: z.string().url().optional(),
  previewVideoUrl: z.string().url().optional(),
  metadata: z.record(z.unknown()).optional(),
});

const listSchema = z.object({
  providerType: z.nativeEnum(ActorProviderType).optional(),
  gender: z.nativeEnum(ActorGender).optional(),
  ageGroup: z.nativeEnum(ActorAgeGroup).optional(),
  vibe: z.nativeEnum(ActorVibe).optional(),
  setting: z.nativeEnum(ActorSetting).optional(),
  isCustom: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export function createActorRouter(deps: {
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
        userId: key.userId, workspaceId: key.workspaceId, email: "",
        plan: "FREE" as import("@repo/types").WorkspacePlan,
        role: "EDITOR" as import("@repo/types").WorkspaceMemberRole,
        apiKeyScopes: key.scopes, isApiKey: true,
      };
    },
  });

  const wid = (c: Parameters<typeof auth>[0]) => c.get("user").workspaceId;

  // GET /actors
  router.get("/", auth, zValidator("query", listSchema), async (c) => {
    const handler = container.resolve(ListActorsHandler);
    const filters = { ...c.req.valid("query"), workspaceId: wid(c) };
    return c.json({ actors: await handler.execute(filters) });
  });

  // POST /actors — create custom actor
  router.post("/", auth, zValidator("json", createCustomSchema), async (c) => {
    const handler = container.resolve(CreateCustomActorHandler);
    const actor = await handler.execute({ workspaceId: wid(c), ...c.req.valid("json") });
    return c.json(actor, 201);
  });

  // POST /actors/sync — trigger HeyGen catalog sync
  router.post("/sync", auth, async (c) => {
    const handler = container.resolve(SyncActorCatalogHandler);
    const result = await handler.execute({ workspaceId: wid(c) });
    return c.json(result);
  });

  // GET /actors/:id
  router.get("/:id", auth, async (c) => {
    const handler = container.resolve(GetActorHandler);
    return c.json(await handler.execute({ actorId: c.req.param("id") }));
  });

  // DELETE /actors/:id
  router.delete("/:id", auth, async (c) => {
    const handler = container.resolve(DeleteActorHandler);
    await handler.execute({ actorId: c.req.param("id"), workspaceId: wid(c) });
    return c.json({ success: true });
  });

  return router;
}

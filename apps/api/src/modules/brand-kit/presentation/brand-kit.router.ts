import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import { UpsertBrandKitHandler, GetBrandKitHandler } from "../application/brand-kit.handlers.js";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const upsertSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  fontFamily: z.string().max(100).optional(),
  fontUrl: z.string().url().optional(),
  logoLightUrl: z.string().url().optional(),
  logoDarkUrl: z.string().url().optional(),
  logoSquareUrl: z.string().url().optional(),
  logomarkUrl: z.string().url().optional(),
  defaultVoiceId: z.string().optional(),
  defaultVoiceSpeed: z.number().min(0.5).max(2).optional(),
  defaultVoicePitch: z.number().min(-10).max(10).optional(),
});

export function createBrandKitRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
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

  // GET /brand-kit
  router.get("/", auth, async (c) => {
    const h = container.resolve(GetBrandKitHandler);
    return c.json(await h.execute({ workspaceId: wid(c) }));
  });

  // PUT /brand-kit — create or update (idempotent upsert)
  router.put("/", auth, zValidator("json", upsertSchema), async (c) => {
    const h = container.resolve(UpsertBrandKitHandler);
    return c.json(await h.execute({ workspaceId: wid(c), ...c.req.valid("json") }));
  });

  return router;
}

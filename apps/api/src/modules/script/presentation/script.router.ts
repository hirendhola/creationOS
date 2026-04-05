import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  GenerateScriptHandler,
  UpdateScriptHandler,
  LockScriptHandler,
  ArchiveScriptHandler,
  ScoreHooksHandler,
} from "../application/commands/script.handlers.js";
import { GetScriptHandler, ListScriptsHandler } from "../application/queries/script.queries.js";
import { ScriptAngle, Tone, ScriptStatus } from "@repo/types";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const generateSchema = z.object({
  campaignId: z.string().uuid(),
  productName: z.string().min(1).max(200),
  productDescription: z.string().min(10).max(2000),
  targetAudience: z.string().min(5).max(500),
  angle: z.nativeEnum(ScriptAngle),
  tone: z.nativeEnum(Tone),
  targetDurationSeconds: z.number().int().min(10).max(120).default(30),
  brandVoice: z.string().optional(),
  exampleAds: z.array(z.string()).max(3).optional(),
});

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  body: z.string().min(10).optional(),
  angle: z.nativeEnum(ScriptAngle).optional(),
  tone: z.nativeEnum(Tone).optional(),
  targetDurationSeconds: z.number().int().min(10).max(120).optional(),
});

const listSchema = z.object({
  campaignId: z.string().uuid().optional(),
  status: z.nativeEnum(ScriptStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

const scoreHooksSchema = z.object({
  productContext: z.string().min(10).max(500),
});

export function createScriptRouter(deps: {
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

  // GET /scripts
  router.get("/", auth, zValidator("query", listSchema), async (c) => {
    const handler = container.resolve(ListScriptsHandler);
    return c.json({ scripts: await handler.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  // POST /scripts/generate
  router.post("/generate", auth, zValidator("json", generateSchema), async (c) => {
    const handler = container.resolve(GenerateScriptHandler);
    const script = await handler.execute({ workspaceId: wid(c), ...c.req.valid("json") });
    return c.json(script, 201);
  });

  // GET /scripts/:id
  router.get("/:id", auth, async (c) => {
    const handler = container.resolve(GetScriptHandler);
    return c.json(await handler.execute({ scriptId: c.req.param("id"), workspaceId: wid(c) }));
  });

  // PATCH /scripts/:id
  router.patch("/:id", auth, zValidator("json", updateSchema), async (c) => {
    const handler = container.resolve(UpdateScriptHandler);
    return c.json(await handler.execute({ scriptId: c.req.param("id"), workspaceId: wid(c), ...c.req.valid("json") }));
  });

  // POST /scripts/:id/lock
  router.post("/:id/lock", auth, async (c) => {
    const handler = container.resolve(LockScriptHandler);
    return c.json(await handler.execute({ scriptId: c.req.param("id"), workspaceId: wid(c) }));
  });

  // POST /scripts/:id/archive
  router.post("/:id/archive", auth, async (c) => {
    const handler = container.resolve(ArchiveScriptHandler);
    await handler.execute({ scriptId: c.req.param("id"), workspaceId: wid(c) });
    return c.json({ success: true });
  });

  // POST /scripts/:id/score-hooks
  router.post("/:id/score-hooks", auth, zValidator("json", scoreHooksSchema), async (c) => {
    const handler = container.resolve(ScoreHooksHandler);
    return c.json(await handler.execute({
      scriptId: c.req.param("id"),
      workspaceId: wid(c),
      ...c.req.valid("json"),
    }));
  });

  return router;
}

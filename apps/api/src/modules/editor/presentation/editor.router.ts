import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  UpdateCompositionHandler, RequestExportHandler,
  GetCompositionHandler, GetExportJobHandler, ListExportJobsHandler,
} from "../application/editor.handlers.js";
import { ExportFormat, ExportQuality, AspectRatio } from "@repo/types";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const updateSchema = z.object({
  config: z.record(z.unknown()),
  expectedVersion: z.number().int().min(1),
});

const exportSchema = z.object({
  format: z.nativeEnum(ExportFormat),
  quality: z.nativeEnum(ExportQuality),
  aspectRatio: z.nativeEnum(AspectRatio),
});

export function createEditorRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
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

  // GET /editor/compositions/:videoId
  router.get("/compositions/:videoId", auth, async (c) => {
    const h = container.resolve(GetCompositionHandler);
    return c.json(await h.execute({ videoId: c.req.param("videoId"), workspaceId: wid(c) }));
  });

  // PATCH /editor/compositions/:videoId
  router.patch("/compositions/:videoId", auth, zValidator("json", updateSchema), async (c) => {
    const h = container.resolve(UpdateCompositionHandler);
    return c.json(await h.execute({ videoId: c.req.param("videoId"), workspaceId: wid(c), ...c.req.valid("json") }));
  });

  // POST /editor/compositions/:videoId/export
  router.post("/compositions/:videoId/export", auth, zValidator("json", exportSchema), async (c) => {
    const h = container.resolve(RequestExportHandler);
    return c.json(await h.execute({ videoId: c.req.param("videoId"), workspaceId: wid(c), ...c.req.valid("json") }), 201);
  });

  // GET /editor/export-jobs/:id
  router.get("/export-jobs/:id", auth, async (c) => {
    const h = container.resolve(GetExportJobHandler);
    return c.json(await h.execute({ exportJobId: c.req.param("id"), workspaceId: wid(c) }));
  });

  // GET /editor/export-jobs
  router.get("/export-jobs", auth, zValidator("query", z.object({
    videoId: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })), async (c) => {
    const h = container.resolve(ListExportJobsHandler);
    return c.json({ exportJobs: await h.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  return router;
}

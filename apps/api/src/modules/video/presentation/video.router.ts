import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  CreateVideoHandler,
  GenerateVideoHandler,
  UpdateVideoStatusHandler,
  DeleteVideoHandler,
} from "../application/commands/video.handlers.js";
import { GetVideoHandler, ListVideosHandler } from "../application/queries/video.queries.js";
import { AspectRatio, VideoStatus } from "@repo/types";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const createSchema = z.object({
  campaignId: z.string().uuid(),
  scriptId: z.string().uuid(),
  actorId: z.string().uuid(),
  title: z.string().min(1).max(200),
  aspectRatio: z.nativeEnum(AspectRatio),
});

const listSchema = z.object({
  campaignId: z.string().uuid().optional(),
  status: z.nativeEnum(VideoStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

// Worker-only status update — validated by secret header in a real deployment
const statusUpdateSchema = z.object({
  status: z.nativeEnum(VideoStatus),
  storageKey: z.string().optional(),
  thumbnailKey: z.string().optional(),
  durationSeconds: z.number().optional(),
  errorMessage: z.string().optional(),
});

export function createVideoRouter(deps: {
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

  // GET /videos
  router.get("/", auth, zValidator("query", listSchema), async (c) => {
    const handler = container.resolve(ListVideosHandler);
    return c.json({ videos: await handler.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  // POST /videos
  router.post("/", auth, zValidator("json", createSchema), async (c) => {
    const handler = container.resolve(CreateVideoHandler);
    const video = await handler.execute({ workspaceId: wid(c), ...c.req.valid("json") });
    return c.json(video, 201);
  });

  // GET /videos/:id
  router.get("/:id", auth, async (c) => {
    const handler = container.resolve(GetVideoHandler);
    return c.json(await handler.execute({ videoId: c.req.param("id"), workspaceId: wid(c) }));
  });

  // DELETE /videos/:id
  router.delete("/:id", auth, async (c) => {
    const handler = container.resolve(DeleteVideoHandler);
    await handler.execute({ videoId: c.req.param("id"), workspaceId: wid(c) });
    return c.json({ success: true });
  });

  // POST /videos/:id/generate — kick off HeyGen job
  router.post("/:id/generate", auth, async (c) => {
    const handler = container.resolve(GenerateVideoHandler);
    const video = await handler.execute({ videoId: c.req.param("id"), workspaceId: wid(c) });
    return c.json(video);
  });

  // PATCH /videos/:id/status — called by the background worker
  router.patch("/:id/status", zValidator("json", statusUpdateSchema), async (c) => {
    const handler = container.resolve(UpdateVideoStatusHandler);
    const video = await handler.execute({ videoId: c.req.param("id"), ...c.req.valid("json") });
    return c.json(video);
  });

  return router;
}

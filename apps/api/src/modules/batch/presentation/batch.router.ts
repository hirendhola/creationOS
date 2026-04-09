import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import { CreateBatchJobHandler, CancelBatchJobHandler } from "../application/commands/batch.handlers.js";
import { GetBatchJobHandler, ListBatchJobsHandler } from "../application/queries/batch.queries.js";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import { BatchJobStatus } from "@repo/types";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const createSchema = z.object({
  campaignId: z.string().uuid(),
  name: z.string().min(1).max(200),
  items: z.array(z.object({
    actorId: z.string().uuid(),
    scriptData: z.record(z.unknown()),
  })).min(1).max(500),
});

const listSchema = z.object({
  campaignId: z.string().uuid().optional(),
  status: z.nativeEnum(BatchJobStatus).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export function createBatchRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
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
  const uid = (c: Parameters<typeof auth>[0]) => c.get("user").userId;

  router.get("/", auth, zValidator("query", listSchema), async (c) => {
    const h = container.resolve(ListBatchJobsHandler);
    return c.json({ batchJobs: await h.execute({ workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  router.post("/", auth, zValidator("json", createSchema), async (c) => {
    const h = container.resolve(CreateBatchJobHandler);
    return c.json(await h.execute({ workspaceId: wid(c), createdBy: uid(c), ...c.req.valid("json") }), 201);
  });

  router.get("/:id", auth, async (c) => {
    const h = container.resolve(GetBatchJobHandler);
    return c.json(await h.execute({ batchJobId: c.req.param("id"), workspaceId: wid(c) }));
  });

  router.post("/:id/cancel", auth, async (c) => {
    const h = container.resolve(CancelBatchJobHandler);
    await h.execute({ batchJobId: c.req.param("id"), workspaceId: wid(c) });
    return c.json({ success: true });
  });

  return router;
}

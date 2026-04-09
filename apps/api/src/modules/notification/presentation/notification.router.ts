import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  GetNotificationsHandler, MarkAllReadHandler,
  GetNotificationPreferencesHandler, UpdateNotificationPreferencesHandler,
} from "../application/notification.handlers.js";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const prefsSchema = z.object({
  emailOnVideoReady: z.boolean().optional(),
  emailOnBatchComplete: z.boolean().optional(),
  emailOnFailure: z.boolean().optional(),
  weeklyDigest: z.boolean().optional(),
  slackWebhookUrl: z.string().url().nullable().optional(),
});

export function createNotificationRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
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

  // GET /notifications
  router.get("/", auth, zValidator("query", z.object({
    unreadOnly: z.coerce.boolean().optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  })), async (c) => {
    const h = container.resolve(GetNotificationsHandler);
    return c.json({ notifications: await h.execute({ userId: uid(c), workspaceId: wid(c), ...c.req.valid("query") }) });
  });

  // POST /notifications/mark-all-read
  router.post("/mark-all-read", auth, async (c) => {
    const h = container.resolve(MarkAllReadHandler);
    return c.json(await h.execute({ userId: uid(c), workspaceId: wid(c) }));
  });

  // GET /notifications/preferences
  router.get("/preferences", auth, async (c) => {
    const h = container.resolve(GetNotificationPreferencesHandler);
    return c.json(await h.execute({ userId: uid(c) }));
  });

  // PUT /notifications/preferences
  router.put("/preferences", auth, zValidator("json", prefsSchema), async (c) => {
    const h = container.resolve(UpdateNotificationPreferencesHandler);
    return c.json(await h.execute({ userId: uid(c), ...c.req.valid("json") }));
  });

  return router;
}

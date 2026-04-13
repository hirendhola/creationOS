import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import { GetPresignedUploadUrlHandler } from "../application/presigned-upload.handler.js";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

const ALLOWED_FOLDERS = ["logos", "avatars", "voices"] as const;
const ALLOWED_CONTENT_TYPES = [
  "image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml",
  "audio/mpeg", "audio/wav", "audio/ogg", "audio/mp4", "audio/webm",
] as const;

export function createUploadRouter(deps: { env: Env; redis: RedisClient }): Hono<{ Variables: AppContextVariables }> {
  const router = new Hono<{ Variables: AppContextVariables }>();

  const auth = authMiddleware({
    jwtPublicKey: deps.env.JWT_PUBLIC_KEY,
    logger: undefined as never,
    apiKeyLookup: async (keyHash: string) => {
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

  /**
   * POST /upload/presigned-url
   *
   * Returns a pre-signed S3/R2 PUT URL. The frontend POPs to this URL with
   * the file binary (never touches the API server). After the direct upload,
   * the frontend sends the publicUrl to the relevant domain endpoint
   * (e.g. PUT /brand-kit with { logoUrl }).
   *
   * Security: Auth required. Folder is whitelisted. ContentType is whitelisted.
   * Key is workspace-scoped so users can only write to their own prefix.
   */
  router.post(
    "/presigned-url",
    auth,
    zValidator("json", z.object({
      filename: z.string().min(1).max(255),
      contentType: z.enum(ALLOWED_CONTENT_TYPES),
      folder: z.enum(ALLOWED_FOLDERS),
    })),
    async (c) => {
      const { filename, contentType, folder } = c.req.valid("json");
      const workspaceId = c.get("user").workspaceId;
      const h = container.resolve<GetPresignedUploadUrlHandler>(GetPresignedUploadUrlHandler);
      return c.json(await h.execute({ workspaceId, filename, contentType, folder }));
    }
  );

  return router;
}

import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authRateLimit, passwordResetRateLimit } from "../../../shared/middleware/rate-limit.middleware.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import { RegisterHandler } from "../application/commands/register.handler.js";
import { LoginHandler, LogoutHandler, RefreshTokenHandler } from "../application/commands/login.handler.js";
import { VerifyEmailHandler, ForgotPasswordHandler, ResetPasswordHandler } from "../application/commands/email.handler.js";
import { CreateApiKeyHandler, RevokeApiKeyHandler } from "../application/commands/api-key.handler.js";
import { GetCurrentUserHandler, ListApiKeysHandler } from "../application/queries/auth.queries.js";
import { ApiKeyScope } from "@repo/types";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";
import type { IUserRepository } from "../domain/user.repository.interface.js";
import type { Env } from "@repo/config";

// ─── Request Schemas ─────────────────────────────────────────────────────────

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(100),
  workspaceId: z.string().uuid(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  workspaceId: z.string().uuid(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const createApiKeySchema = z.object({
  name: z.string().min(1).max(100),
  scopes: z.array(z.nativeEnum(ApiKeyScope)).min(1),
  expiresAt: z.string().datetime().optional(),
});

// ─── Router Factory ──────────────────────────────────────────────────────────

export function createAuthRouter(deps: {
  redis: RedisClient;
  env: Env;
}): Hono<{ Variables: AppContextVariables }> {
  const router = new Hono<{ Variables: AppContextVariables }>();

  const getAuth = () => authMiddleware({
    jwtPublicKey: deps.env.JWT_PUBLIC_KEY,
    logger: container.resolve<import("@repo/logger").Logger>(TOKENS.Config as unknown as string) as never,
    apiKeyLookup: async (keyHash) => {
      const users = container.resolve<IUserRepository>(TOKENS.UserRepository);
      const key = await users.findApiKeyByHash(keyHash);
      if (!key || key.deletedAt) return null;
      await users.updateApiKeyLastUsed(key.id);
      // Minimal auth user — full workspace context added by workspace middleware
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

  // ── POST /auth/register ──────────────────────────────────────────────────
  router.post(
    "/register",
    authRateLimit(deps.redis),
    zValidator("json", registerSchema),
    async (c) => {
      const handler = container.resolve(RegisterHandler);
      const body = c.req.valid("json");
      const result = await handler.execute(body);
      return c.json(result, 201);
    },
  );

  // ── POST /auth/login ─────────────────────────────────────────────────────
  router.post(
    "/login",
    authRateLimit(deps.redis),
    zValidator("json", loginSchema),
    async (c) => {
      const handler = container.resolve(LoginHandler);
      const body = c.req.valid("json");
      const result = await handler.execute({
        ...body,
        userAgent: c.req.header("User-Agent"),
        ipAddress: c.req.header("CF-Connecting-IP") ?? c.req.header("X-Forwarded-For"),
      });
      return c.json(result);
    },
  );

  // ── POST /auth/logout ────────────────────────────────────────────────────
  router.post(
    "/logout",
    getAuth(),
    async (c) => {
      const handler = container.resolve(LogoutHandler);
      const sessionId = c.req.header("X-Session-Id");
      if (!sessionId) return c.json({ error: { code: "MISSING_SESSION_ID", message: "X-Session-Id header is required." } }, 400);
      await handler.execute({ sessionId });
      return c.json({ success: true });
    },
  );

  // ── POST /auth/refresh ───────────────────────────────────────────────────
  router.post(
    "/refresh",
    zValidator("json", refreshSchema),
    async (c) => {
      const handler = container.resolve(RefreshTokenHandler);
      const { refreshToken } = c.req.valid("json");
      const result = await handler.execute({ refreshToken });
      return c.json(result);
    },
  );

  // ── GET /auth/verify-email?token=... ─────────────────────────────────────
  router.get("/verify-email", async (c) => {
    const token = c.req.query("token");
    if (!token) return c.json({ error: { code: "MISSING_TOKEN", message: "Token is required." } }, 400);
    const handler = container.resolve(VerifyEmailHandler);
    await handler.execute({ token });
    return c.json({ success: true, message: "Email verified successfully." });
  });

  // ── POST /auth/forgot-password ───────────────────────────────────────────
  router.post(
    "/forgot-password",
    passwordResetRateLimit(deps.redis),
    zValidator("json", forgotPasswordSchema),
    async (c) => {
      const handler = container.resolve(ForgotPasswordHandler);
      await handler.execute(c.req.valid("json"));
      // Always 200 — never reveal if email exists
      return c.json({ success: true, message: "If that email exists, a reset link has been sent." });
    },
  );

  // ── POST /auth/reset-password ────────────────────────────────────────────
  router.post(
    "/reset-password",
    zValidator("json", resetPasswordSchema),
    async (c) => {
      const handler = container.resolve(ResetPasswordHandler);
      await handler.execute(c.req.valid("json"));
      return c.json({ success: true, message: "Password updated successfully." });
    },
  );

  // ── GET /auth/me ─────────────────────────────────────────────────────────
  router.get(
    "/me",
    getAuth(),
    async (c) => {
      const handler = container.resolve(GetCurrentUserHandler);
      const { userId } = c.get("user");
      const result = await handler.execute({ userId });
      return c.json(result);
    },
  );

  // ── GET /auth/api-keys ───────────────────────────────────────────────────
  router.get(
    "/api-keys",
    getAuth(),
    async (c) => {
      const handler = container.resolve(ListApiKeysHandler);
      const { workspaceId } = c.get("user");
      const result = await handler.execute({ workspaceId });
      return c.json({ apiKeys: result });
    },
  );

  // ── POST /auth/api-keys ──────────────────────────────────────────────────
  router.post(
    "/api-keys",
    getAuth(),
    zValidator("json", createApiKeySchema),
    async (c) => {
      const handler = container.resolve(CreateApiKeyHandler);
      const { userId, workspaceId } = c.get("user");
      const body = c.req.valid("json");
      const result = await handler.execute({
        workspaceId,
        userId,
        name: body.name,
        scopes: body.scopes,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
      });
      return c.json({
        rawKey: result.rawKey,
        apiKey: {
          id: result.apiKey.id,
          name: result.apiKey.name,
          prefix: result.apiKey.prefix,
          scopes: result.apiKey.scopes,
          expiresAt: result.apiKey.expiresAt?.toISOString() ?? null,
        },
      }, 201);
    },
  );

  // ── DELETE /auth/api-keys/:id ────────────────────────────────────────────
  router.delete(
    "/api-keys/:id",
    getAuth(),
    async (c) => {
      const handler = container.resolve(RevokeApiKeyHandler);
      const { userId, workspaceId } = c.get("user");
      const apiKeyId = c.req.param("id");
      await handler.execute({ apiKeyId, workspaceId, requestingUserId: userId });
      return c.json({ success: true });
    },
  );

  return router;
}

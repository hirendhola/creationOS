import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { container } from "tsyringe";
import type { AppContextVariables } from "../../../shared/types/context.js";
import { authMiddleware } from "../../../shared/middleware/auth.middleware.js";
import { TOKENS } from "../../../shared/tokens.js";
import {
  CreateWorkspaceHandler,
  UpdateWorkspaceHandler,
  DeleteWorkspaceHandler,
  InviteMemberHandler,
  AcceptInviteHandler,
  ChangeMemberRoleHandler,
  RemoveMemberHandler,
} from "../application/commands/workspace.handlers.js";
import {
  GetWorkspaceHandler,
  ListMyWorkspacesHandler,
  ListMembersHandler,
} from "../application/queries/workspace.queries.js";
import { WorkspaceMemberRole } from "@repo/types";
import type { IUserRepository } from "../../auth/domain/user.repository.interface.js";
import type { Env } from "@repo/config";
import type { RedisClient } from "../../../infrastructure/cache/redis.client.js";

// ─── Schemas ─────────────────────────────────────────────────────────────────

const createSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/),
});

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: z.string().min(2).max(50).regex(/^[a-z0-9-]+$/).optional(),
  logoUrl: z.string().url().nullable().optional(),
  onboardingStep: z.number().int().min(0).optional(),
  settings: z.record(z.unknown()).optional(),
});

const inviteSchema = z.object({
  email: z.string().email(),
  role: z.nativeEnum(WorkspaceMemberRole),
});

const changeRoleSchema = z.object({
  role: z.nativeEnum(WorkspaceMemberRole),
});

// ─── Router Factory ───────────────────────────────────────────────────────────

export function createWorkspaceRouter(deps: {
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

  // ── GET /workspaces — list all workspaces for current user ────────────────
  router.get("/", auth, async (c) => {
    const handler = container.resolve(ListMyWorkspacesHandler);
    const { userId } = c.get("user");
    const result = await handler.execute({ userId });
    return c.json({ workspaces: result });
  });

  // ── POST /workspaces — create new workspace ───────────────────────────────
  router.post("/", auth, zValidator("json", createSchema), async (c) => {
    const handler = container.resolve(CreateWorkspaceHandler);
    const { userId } = c.get("user");
    const { name, slug } = c.req.valid("json");
    const workspace = await handler.execute({ name, slug, ownerId: userId });
    return c.json(workspace, 201);
  });

  // ── GET /workspaces/:id ────────────────────────────────────────────────────
  router.get("/:id", auth, async (c) => {
    const handler = container.resolve(GetWorkspaceHandler);
    const { userId } = c.get("user");
    const result = await handler.execute({
      workspaceId: c.req.param("id"),
      requestingUserId: userId,
    });
    return c.json(result);
  });

  // ── PATCH /workspaces/:id ──────────────────────────────────────────────────
  router.patch("/:id", auth, zValidator("json", updateSchema), async (c) => {
    const handler = container.resolve(UpdateWorkspaceHandler);
    const { userId } = c.get("user");
    const result = await handler.execute({
      workspaceId: c.req.param("id"),
      requestingUserId: userId,
      ...c.req.valid("json"),
    });
    return c.json(result);
  });

  // ── DELETE /workspaces/:id ─────────────────────────────────────────────────
  router.delete("/:id", auth, async (c) => {
    const handler = container.resolve(DeleteWorkspaceHandler);
    const { userId } = c.get("user");
    await handler.execute({ workspaceId: c.req.param("id"), requestingUserId: userId });
    return c.json({ success: true });
  });

  // ── GET /workspaces/:id/members ────────────────────────────────────────────
  router.get("/:id/members", auth, async (c) => {
    const handler = container.resolve(ListMembersHandler);
    const { userId } = c.get("user");
    const members = await handler.execute({
      workspaceId: c.req.param("id"),
      requestingUserId: userId,
    });
    return c.json({ members });
  });

  // ── POST /workspaces/:id/members — invite ──────────────────────────────────
  router.post("/:id/members", auth, zValidator("json", inviteSchema), async (c) => {
    const handler = container.resolve(InviteMemberHandler);
    const { userId } = c.get("user");
    const { email, role } = c.req.valid("json");
    const result = await handler.execute({
      workspaceId: c.req.param("id"),
      requestingUserId: userId,
      inviteEmail: email,
      role,
    });
    return c.json(result, 201);
  });

  // ── POST /workspaces/accept-invite — accept invite token ──────────────────
  router.post("/accept-invite", auth, async (c) => {
    const handler = container.resolve(AcceptInviteHandler);
    const { userId } = c.get("user");
    const token = c.req.query("token");
    if (!token) return c.json({ error: { code: "MISSING_TOKEN", message: "token query param required." } }, 400);
    const workspace = await handler.execute({ inviteToken: token, userId });
    return c.json(workspace);
  });

  // ── PATCH /workspaces/:id/members/:memberId/role ───────────────────────────
  router.patch(
    "/:id/members/:memberId/role",
    auth,
    zValidator("json", changeRoleSchema),
    async (c) => {
      const handler = container.resolve(ChangeMemberRoleHandler);
      const { userId } = c.get("user");
      await handler.execute({
        workspaceId: c.req.param("id"),
        requestingUserId: userId,
        memberId: c.req.param("memberId"),
        newRole: c.req.valid("json").role,
      });
      return c.json({ success: true });
    },
  );

  // ── DELETE /workspaces/:id/members/:memberId ───────────────────────────────
  router.delete("/:id/members/:memberId", auth, async (c) => {
    const handler = container.resolve(RemoveMemberHandler);
    const { userId } = c.get("user");
    await handler.execute({
      workspaceId: c.req.param("id"),
      requestingUserId: userId,
      memberId: c.req.param("memberId"),
    });
    return c.json({ success: true });
  });

  return router;
}

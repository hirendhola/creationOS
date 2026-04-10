import type { MiddlewareHandler } from "hono";
import { container } from "tsyringe";
import { ForbiddenError } from "@repo/errors";
import type { AppContextVariables } from "../types/context.js";
import type { PrismaClient } from "@prisma/client";
import { TOKENS } from "../tokens.js";

/**
 * Middleware: Workspace Guard
 *
 * Validates that the authenticated user is actually a member of the workspace
 * they claim (via JWT workspaceId or :workspaceId route param).
 *
 * Prevents workspaceId spoofing — a user with a valid JWT for workspace A
 * cannot access workspace B's resources by changing the URL param.
 *
 * Usage:
 *   router.get("/:workspaceId/resource", auth, workspaceGuard(), handler)
 *
 * The guard reads workspaceId from:
 *   1. Route param :workspaceId (if present) — validates it matches auth token
 *   2. c.get("user").workspaceId (from JWT) — validates membership in DB
 */
export const workspaceGuard = (): MiddlewareHandler<{ Variables: AppContextVariables }> => {
  return async (c, next) => {
    const authUser = c.get("user");

    // If route has :workspaceId param, ensure it matches the token's workspaceId
    const paramWorkspaceId = c.req.param("workspaceId") ?? c.req.param("id");
    if (paramWorkspaceId && paramWorkspaceId !== authUser.workspaceId) {
      // Allow if user is a member of the param workspace (cross-workspace admin)
      const prisma = container.resolve<PrismaClient>(TOKENS.PrismaClient);
      const membership = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: paramWorkspaceId,
            userId: authUser.userId,
          },
        },
        select: { role: true },
      });
      if (!membership) {
        throw new ForbiddenError(`You are not a member of workspace '${paramWorkspaceId}'.`);
      }
    } else {
      // Validate the JWT workspaceId membership exists in DB
      // (guards against stale tokens where membership was revoked)
      const prisma = container.resolve<PrismaClient>(TOKENS.PrismaClient);
      const membership = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: authUser.workspaceId,
            userId: authUser.userId,
          },
        },
        select: { role: true },
      });
      if (!membership) {
        throw new ForbiddenError("Your workspace membership has been revoked.");
      }
    }

    return next();
  };
};

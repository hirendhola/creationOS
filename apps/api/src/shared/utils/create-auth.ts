import { container } from "tsyringe";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { TOKENS } from "../tokens.js";
import type { Env } from "@repo/config";
import type { Logger } from "@repo/logger";
import type { IUserRepository } from "../../modules/auth/domain/user.repository.interface.js";
import type { AuthUser } from "../types/context.js";
import type { WorkspacePlan, WorkspaceMemberRole } from "@repo/types";

/**
 * Shared auth middleware factory.
 *
 * Eliminates the 20-line boilerplate repeated across every router.
 * Resolves the Logger and UserRepository from the DI container at call-time
 * (not at factory-time) so container warm-up order doesn't matter.
 *
 * Usage:
 *   const auth = createAuth(deps.env);
 *   router.get("/protected", auth, handler);
 */
export function createAuth(env: Env) {
  return authMiddleware({
    jwtPublicKey: env.JWT_PUBLIC_KEY,
    get logger() {
      // Resolved lazily — container is fully built by the time any request arrives
      return container.resolve<Logger>(TOKENS.Logger);
    },
    apiKeyLookup: async (keyHash: string): Promise<AuthUser | null> => {
      const users = container.resolve<IUserRepository>(TOKENS.UserRepository);
      const key = await users.findApiKeyByHash(keyHash);
      if (!key || key.deletedAt) return null;

      // Update last-used timestamp (fire-and-forget)
      users.updateApiKeyLastUsed(key.id).catch(() => undefined);

      return {
        userId: key.userId,
        workspaceId: key.workspaceId,
        email: "",
        plan: "FREE" as WorkspacePlan,
        role: "EDITOR" as WorkspaceMemberRole,
        apiKeyScopes: key.scopes,
        isApiKey: true,
      };
    },
  });
}

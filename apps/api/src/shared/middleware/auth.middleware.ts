import type { MiddlewareHandler } from "hono";
import { UnauthorizedError } from "@repo/errors";
import type { Logger } from "@repo/logger";
import type { AuthUser } from "../types/context.js";
import type { WorkspacePlan, WorkspaceMemberRole } from "@repo/types";
import * as jose from "jose";

interface AuthMiddlewareOptions {
  jwtPublicKey: string; // base64-encoded PEM
  logger?: Logger;      // optional — defaults to console
  apiKeyLookup: (keyHash: string) => Promise<AuthUser | null>;
}

/**
 * Middleware 5: Auth
 * Validates JWT (RS256) or API key (Bearer token).
 * Populates c.get('user') with the authenticated AuthUser.
 * Rejects with 401 if no valid credentials are provided.
 *
 * Token priority: JWT > API key
 * API keys are identified by the "cros_" prefix.
 */
export const authMiddleware = (opts: AuthMiddlewareOptions): MiddlewareHandler => {
  let cachedPublicKey: jose.KeyLike | undefined;

  async function getPublicKey(): Promise<jose.KeyLike> {
    if (cachedPublicKey) return cachedPublicKey;
    const pemBytes = Buffer.from(opts.jwtPublicKey, "base64").toString("utf-8");
    cachedPublicKey = await jose.importSPKI(pemBytes, "RS256");
    return cachedPublicKey;
  }

  return async (c, next) => {
    const authHeader = c.req.header("Authorization");

    if (!authHeader) {
      throw new UnauthorizedError("Authorization header is required.");
    }

    const [scheme, token] = authHeader.split(" ");

    if (!scheme || !token) {
      throw new UnauthorizedError("Invalid Authorization header format. Use: Bearer <token>");
    }

    if (scheme !== "Bearer") {
      throw new UnauthorizedError(`Unsupported auth scheme: ${scheme}. Use Bearer.`);
    }

    // ── API key branch (prefix: cros_) ────────────────────────────────────────
    if (token.startsWith("cros_")) {
      const { createHash } = await import("crypto");
      const keyHash = createHash("sha256").update(token).digest("hex");
      const user = await opts.apiKeyLookup(keyHash);

      if (!user) {
        throw new UnauthorizedError("Invalid or revoked API key.");
      }

      c.set("user", { ...user, isApiKey: true });
      return next();
    }

    // ── JWT branch ────────────────────────────────────────────────────────────
    try {
      const publicKey = await getPublicKey();
      const { payload } = await jose.jwtVerify(token, publicKey, {
        algorithms: ["RS256"],
      });

      const user: AuthUser = {
        userId: payload["sub"] as string,
        workspaceId: payload["workspaceId"] as string,
        email: payload["email"] as string,
        plan: payload["plan"] as WorkspacePlan,
        role: payload["role"] as WorkspaceMemberRole,
        isApiKey: false,
      };

      c.set("user", user);
      return next();
    } catch (err) {
      if (err instanceof jose.errors.JWTExpired) {
        throw new UnauthorizedError("Access token has expired. Please refresh.");
      }
      throw new UnauthorizedError("Invalid access token.");
    }
  };
};

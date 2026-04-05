import { injectable, inject } from "tsyringe";
import { randomBytes, createHash } from "crypto";
import * as argon2 from "@node-rs/argon2";
import * as jose from "jose";
import type { IEventBus } from "@repo/events";
import type { Env } from "@repo/config";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IUserRepository } from "../../domain/user.repository.interface.js";
import type { ISessionStore, SessionPayload } from "../../domain/session.store.interface.js";
import {
  UserLoggedInEvent,
  UserLoggedOutEvent,
} from "../../domain/auth.events.js";
import {
  InvalidCredentialsError,
  EmailNotVerifiedError,
  InvalidTokenError,
  SessionExpiredError,
} from "../../domain/auth.errors.js";

// ─── Login ────────────────────────────────────────────────────────────────────

export interface LoginCommand {
  email: string;
  password: string;
  userAgent?: string;
  ipAddress?: string;
  workspaceId: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  userId: string;
}

@injectable()
export class LoginHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
    @inject(TOKENS.SessionStore) private readonly sessions: ISessionStore,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
    @inject(TOKENS.Config) private readonly env: Env,
  ) {}

  async execute(cmd: LoginCommand): Promise<AuthTokens> {
    const user = await this.users.findByEmail(cmd.email.toLowerCase());

    // Constant-time failure (prevent email enumeration)
    if (!user || !user.passwordHash) {
      await argon2.hash("dummy_password_to_prevent_timing_attack");
      throw new InvalidCredentialsError();
    }

    const valid = await argon2.verify(user.passwordHash, cmd.password);
    if (!valid) throw new InvalidCredentialsError();

    if (!user.emailVerifiedAt) throw new EmailNotVerifiedError();

    const { accessToken, refreshToken, sessionId } = await this.issueTokens(
      user.id,
      cmd.workspaceId,
      cmd.userAgent,
      cmd.ipAddress,
    );

    await this.events.publish(new UserLoggedInEvent(user.id, sessionId));

    return { accessToken, refreshToken, userId: user.id };
  }

  private async issueTokens(
    userId: string,
    workspaceId: string,
    userAgent?: string,
    ipAddress?: string,
  ) {
    const sessionId = randomBytes(32).toString("hex");
    const refreshToken = randomBytes(48).toString("base64url");
    const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
    const accessToken = await signJwt(userId, workspaceId, this.env);

    await this.sessions.set(sessionId, {
      sessionId,
      userId,
      workspaceId,
      tokenHash,
      userAgent,
      ipAddress,
      createdAt: new Date().toISOString(),
    });

    return { sessionId, accessToken, refreshToken };
  }
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export interface LogoutCommand {
  sessionId: string;
}

@injectable()
export class LogoutHandler {
  constructor(
    @inject(TOKENS.SessionStore) private readonly sessions: ISessionStore,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: LogoutCommand): Promise<void> {
    await this.sessions.delete(cmd.sessionId);
    await this.events.publish(new UserLoggedOutEvent(cmd.sessionId));
  }
}

// ─── Refresh Token ────────────────────────────────────────────────────────────

export interface RefreshTokenCommand {
  refreshToken: string;
}

@injectable()
export class RefreshTokenHandler {
  constructor(
    @inject(TOKENS.SessionStore) private readonly sessions: ISessionStore,
    @inject(TOKENS.Config) private readonly env: Env,
  ) {}

  async execute(cmd: RefreshTokenCommand): Promise<{ accessToken: string; refreshToken: string }> {
    const tokenHash = createHash("sha256").update(cmd.refreshToken).digest("hex");

    // Find session by scanning — in production use a hash-indexed lookup
    // For now we embed sessionId in the refresh token (base64url-encoded JSON prefix)
    // The token format: <base64url(sessionId)>.<48-random-bytes>
    let sessionId: string;
    try {
      const [encodedSessionId] = cmd.refreshToken.split(".");
      sessionId = Buffer.from(encodedSessionId ?? "", "base64url").toString("utf-8");
    } catch {
      throw new InvalidTokenError("Malformed refresh token.");
    }

    const session = await this.sessions.get(sessionId);
    if (!session) throw new SessionExpiredError();

    if (session.tokenHash !== tokenHash) {
      // Token reuse detected — invalidate session
      await this.sessions.delete(sessionId);
      throw new InvalidTokenError("Refresh token reuse detected. Session terminated.");
    }

    // Rotate refresh token
    const newRefreshToken = `${Buffer.from(sessionId).toString("base64url")}.${randomBytes(48).toString("base64url")}`;
    const newTokenHash = createHash("sha256").update(newRefreshToken).digest("hex");

    await this.sessions.set(sessionId, {
      ...session,
      tokenHash: newTokenHash,
    });

    const accessToken = await signJwt(session.userId, session.workspaceId, this.env);

    return { accessToken, refreshToken: newRefreshToken };
  }
}

// ─── Shared JWT utility ───────────────────────────────────────────────────────

export async function signJwt(
  userId: string,
  workspaceId: string,
  env: Env,
): Promise<string> {
  const pemBytes = Buffer.from(env.JWT_PRIVATE_KEY, "base64").toString("utf-8");
  const privateKey = await jose.importPKCS8(pemBytes, "RS256");

  return new jose.SignJWT({ workspaceId })
    .setProtectedHeader({ alg: "RS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(privateKey);
}

import { injectable, inject } from "tsyringe";
import { randomBytes, createHash } from "crypto";
import * as argon2 from "@node-rs/argon2";
import * as jose from "jose";
import type { IEventBus } from "@repo/events";
import type { Env } from "@repo/config";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IUserRepository } from "../../domain/user.repository.interface.js";
import type { ISessionStore } from "../../domain/session.store.interface.js";
import {
  UserRegisteredEvent,
  UserLoggedInEvent,
} from "../../domain/auth.events.js";
import {
  InvalidCredentialsError,
  EmailAlreadyExistsError,
  EmailNotVerifiedError,
} from "../../domain/auth.errors.js";

export interface RegisterCommand {
  email: string;
  password: string;
  name: string;
  workspaceId: string;
}

export interface RegisterResult {
  userId: string;
  accessToken: string;
  refreshToken: string;
}

/**
 * RegisterHandler
 *
 * Flow:
 *  1. Check email uniqueness
 *  2. Hash password (argon2id)
 *  3. Persist user
 *  4. Issue session + tokens
 *  5. Emit UserRegisteredEvent
 */
@injectable()
export class RegisterHandler {
  constructor(
    @inject(TOKENS.UserRepository)
    private readonly users: IUserRepository,
    @inject(TOKENS.SessionStore)
    private readonly sessions: ISessionStore,
    @inject(TOKENS.EventBus)
    private readonly events: IEventBus,
    @inject(TOKENS.Config)
    private readonly env: Env,
  ) {}

  async execute(cmd: RegisterCommand): Promise<RegisterResult> {
    // 1. Check email uniqueness
    const existing = await this.users.findByEmail(cmd.email.toLowerCase());
    if (existing) {
      throw new EmailAlreadyExistsError(cmd.email);
    }

    // 2. Hash password
    const passwordHash = await argon2.hash(cmd.password, {
      algorithm: 2, // Argon2id
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    // 3. Create user
    const user = await this.users.create({
      email: cmd.email.toLowerCase(),
      name: cmd.name,
      passwordHash,
    });

    // 4. Issue tokens
    const { accessToken, refreshToken, sessionId } = await this.issueSession(
      user.id,
      cmd.workspaceId,
    );

    // 5. Emit domain event
    await this.events.publish(
      new UserRegisteredEvent(user.id, user.email, cmd.workspaceId),
    );

    return { userId: user.id, accessToken, refreshToken };
  }

  private async issueSession(userId: string, workspaceId: string) {
    const sessionId = randomBytes(32).toString("hex");
    const refreshToken = randomBytes(48).toString("base64url");
    const tokenHash = createHash("sha256").update(refreshToken).digest("hex");
    const accessToken = await this.signJwt(userId, workspaceId);

    await this.sessions.set(sessionId, {
      sessionId,
      userId,
      workspaceId,
      tokenHash,
      createdAt: new Date().toISOString(),
    });

    return { sessionId, accessToken, refreshToken };
  }

  private async signJwt(userId: string, workspaceId: string): Promise<string> {
    const pemBytes = Buffer.from(this.env.JWT_PRIVATE_KEY, "base64").toString(
      "utf-8",
    );
    const privateKey = await jose.importPKCS8(pemBytes, "RS256");

    return new jose.SignJWT({ workspaceId })
      .setProtectedHeader({ alg: "RS256" })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime("15m")
      .sign(privateKey);
  }
}

import { injectable, inject } from "tsyringe";
import { randomBytes, createHash } from "crypto";
import type { IEventBus } from "@repo/events";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IUserRepository } from "../../domain/user.repository.interface.js";
import {
  PasswordResetRequestedEvent,
  PasswordResetCompletedEvent,
  EmailVerifiedEvent,
} from "../../domain/auth.events.js";
import { InvalidTokenError } from "../../domain/auth.errors.js";
import * as argon2 from "@node-rs/argon2";

// ─── Verify Email ─────────────────────────────────────────────────────────────

export interface VerifyEmailCommand {
  token: string;
}

@injectable()
export class VerifyEmailHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: VerifyEmailCommand): Promise<void> {
    const record = await this.users.findVerificationToken(cmd.token);

    if (!record || record.expiresAt < new Date()) {
      if (record) await this.users.deleteVerificationToken(cmd.token);
      throw new InvalidTokenError("Email verification link is invalid or has expired.");
    }

    await this.users.update(record.userId, {
      emailVerifiedAt: new Date(),
    });

    await this.users.deleteVerificationToken(cmd.token);
    await this.events.publish(new EmailVerifiedEvent(record.userId));
  }
}

// ─── Forgot Password ──────────────────────────────────────────────────────────

export interface ForgotPasswordCommand {
  email: string;
}

@injectable()
export class ForgotPasswordHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: ForgotPasswordCommand): Promise<void> {
    const user = await this.users.findByEmail(cmd.email.toLowerCase());

    // Always return success to prevent email enumeration
    if (!user) return;

    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.users.createVerificationToken(user.id, token, expiresAt);

    await this.events.publish(
      new PasswordResetRequestedEvent(user.id, token, user.email),
    );
  }
}

// ─── Reset Password ───────────────────────────────────────────────────────────

export interface ResetPasswordCommand {
  token: string;
  newPassword: string;
}

@injectable()
export class ResetPasswordHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: ResetPasswordCommand): Promise<void> {
    const record = await this.users.findVerificationToken(cmd.token);

    if (!record || record.expiresAt < new Date()) {
      if (record) await this.users.deleteVerificationToken(cmd.token);
      throw new InvalidTokenError("Password reset link is invalid or has expired.");
    }

    const passwordHash = await argon2.hash(cmd.newPassword, {
      algorithm: 2, // Argon2id
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    await this.users.update(record.userId, { passwordHash });
    await this.users.deleteVerificationToken(cmd.token);
    await this.events.publish(new PasswordResetCompletedEvent(record.userId));
  }
}

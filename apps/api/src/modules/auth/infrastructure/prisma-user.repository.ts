import { injectable, inject } from "tsyringe";
import { PrismaClient } from "@prisma/client";
import { createHash } from "crypto";
import { randomUUID } from "crypto";
import { TOKENS } from "../../../shared/tokens.js";
import type {
  IUserRepository,
  UserRecord,
  CreateUserData,
  UpdateUserData,
  ApiKeyRecord,
  CreateApiKeyData,
  VerificationTokenRecord,
} from "../domain/user.repository.interface.js";

/**
 * PrismaUserRepository — concrete implementation of IUserRepository.
 * This lives in the infrastructure layer — domain code never imports Prisma directly.
 */
@injectable()
export class PrismaUserRepository implements IUserRepository {
  constructor(
    @inject(TOKENS.PrismaClient)
    private readonly prisma: PrismaClient,
  ) {}

  async findById(id: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    return user ? toUserRecord(user) : null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findFirst({
      where: { email: email.toLowerCase(), deletedAt: null },
    });
    return user ? toUserRecord(user) : null;
  }

  async create(data: CreateUserData): Promise<UserRecord> {
    const user = await this.prisma.user.create({
      data: {
        id: data.id ?? randomUUID(),
        email: data.email.toLowerCase(),
        name: data.name,
        passwordHash: data.passwordHash,
        avatarUrl: data.avatarUrl,
      },
    });
    return toUserRecord(user);
  }

  async update(id: string, data: Partial<UpdateUserData>): Promise<UserRecord> {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.avatarUrl !== undefined && { avatarUrl: data.avatarUrl }),
        ...(data.passwordHash !== undefined && { passwordHash: data.passwordHash }),
        ...(data.emailVerifiedAt !== undefined && { emailVerifiedAt: data.emailVerifiedAt }),
        ...(data.metaAccessToken !== undefined && { metaAccessToken: data.metaAccessToken }),
        ...(data.metaAccessTokenExpiresAt !== undefined && { metaAccessTokenExpiresAt: data.metaAccessTokenExpiresAt }),
      },
    });
    return toUserRecord(user);
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // ── API Keys ────────────────────────────────────────────────────────────────

  async findApiKeyByHash(keyHash: string): Promise<ApiKeyRecord | null> {
    const key = await this.prisma.apiKey.findFirst({
      where: { keyHash, deletedAt: null },
    });
    if (!key) return null;
    return toApiKeyRecord(key);
  }

  async createApiKey(data: CreateApiKeyData): Promise<ApiKeyRecord> {
    const key = await this.prisma.apiKey.create({
      data: {
        workspaceId: data.workspaceId,
        userId: data.userId,
        name: data.name,
        keyHash: data.keyHash,
        prefix: data.prefix,
        scopes: data.scopes,
        expiresAt: data.expiresAt,
      },
    });
    return toApiKeyRecord(key);
  }

  async listApiKeys(workspaceId: string): Promise<ApiKeyRecord[]> {
    const keys = await this.prisma.apiKey.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
    });
    return keys.map(toApiKeyRecord);
  }

  async revokeApiKey(id: string): Promise<void> {
    await this.prisma.apiKey.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async updateApiKeyLastUsed(id: string): Promise<void> {
    await this.prisma.apiKey.update({
      where: { id },
      data: { lastUsedAt: new Date() },
    });
  }

  // ── Verification Tokens (via Redis-style table or a separate kv table) ─────
  // We store these in a Redis key: "vtoken:<token>" → { userId, expiresAt }
  // For the DB fallback, we could add a separate table — but keeping it simple
  // using a JSON column on a temp table approach below.
  //
  // Using a dedicated cache key pattern in Redis is cleaner — the real impl
  // would inject ISessionStore for this. For now, use a simple DB approach
  // via a separate table that we can add to the schema in Phase 3 migration.

  async createVerificationToken(
    userId: string,
    token: string,
    expiresAt: Date,
  ): Promise<void> {
    // Use upsert to handle resend-verification scenarios
    await this.prisma.$executeRaw`
      INSERT INTO verification_tokens (user_id, token, expires_at)
      VALUES (${userId}::uuid, ${token}, ${expiresAt})
      ON CONFLICT (token) DO NOTHING
    `;
  }

  async findVerificationToken(token: string): Promise<VerificationTokenRecord | null> {
    const result = await this.prisma.$queryRaw<
      Array<{ user_id: string; token: string; expires_at: Date }>
    >`
      SELECT user_id, token, expires_at
      FROM verification_tokens
      WHERE token = ${token}
      LIMIT 1
    `;

    const row = result[0];
    if (!row) return null;

    return { userId: row.user_id, token: row.token, expiresAt: row.expires_at };
  }

  async deleteVerificationToken(token: string): Promise<void> {
    await this.prisma.$executeRaw`
      DELETE FROM verification_tokens WHERE token = ${token}
    `;
  }
}

// ─── Mapper helpers ───────────────────────────────────────────────────────────

function toUserRecord(u: {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  passwordHash: string | null;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}): UserRecord {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    avatarUrl: u.avatarUrl,
    passwordHash: u.passwordHash,
    emailVerifiedAt: u.emailVerifiedAt,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    deletedAt: u.deletedAt,
  };
}

function toApiKeyRecord(k: {
  id: string;
  workspaceId: string;
  userId: string;
  name: string;
  keyHash: string;
  prefix: string;
  scopes: string[];
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  createdAt: Date;
  deletedAt: Date | null;
}): ApiKeyRecord {
  return {
    id: k.id,
    workspaceId: k.workspaceId,
    userId: k.userId,
    name: k.name,
    keyHash: k.keyHash,
    prefix: k.prefix,
    scopes: k.scopes as import("@repo/types").ApiKeyScope[],
    expiresAt: k.expiresAt,
    lastUsedAt: k.lastUsedAt,
    createdAt: k.createdAt,
    deletedAt: k.deletedAt,
  };
}

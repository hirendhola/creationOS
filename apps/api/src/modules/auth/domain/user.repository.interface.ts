import type { ApiKeyScope } from "@repo/types";

/**
 * IUserRepository — port interface for User persistence.
 * The Prisma adapter implements this interface.
 * Tests inject a fake / in-memory implementation via the same interface.
 */
export interface IUserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  create(data: CreateUserData): Promise<UserRecord>;
  update(id: string, data: Partial<UpdateUserData>): Promise<UserRecord>;
  softDelete(id: string): Promise<void>;

  // API key operations
  findApiKeyByHash(keyHash: string): Promise<ApiKeyRecord | null>;
  createApiKey(data: CreateApiKeyData): Promise<ApiKeyRecord>;
  listApiKeys(workspaceId: string): Promise<ApiKeyRecord[]>;
  revokeApiKey(id: string): Promise<void>;
  updateApiKeyLastUsed(id: string): Promise<void>;

  // Token operations (for email verify + password reset)
  createVerificationToken(userId: string, token: string, expiresAt: Date): Promise<void>;
  findVerificationToken(token: string): Promise<VerificationTokenRecord | null>;
  deleteVerificationToken(token: string): Promise<void>;
}

// ─── Value types ─────────────────────────────────────────────────────────────

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  passwordHash: string | null;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateUserData {
  id?: string;
  email: string;
  name: string;
  passwordHash?: string;
  avatarUrl?: string;
}

export interface UpdateUserData {
  name: string;
  avatarUrl: string | null;
  passwordHash: string | null;
  emailVerifiedAt: Date | null;
  metaAccessToken: string | null;
  metaAccessTokenExpiresAt: Date | null;
}

export interface ApiKeyRecord {
  id: string;
  workspaceId: string;
  userId: string;
  name: string;
  keyHash: string;
  prefix: string;
  scopes: ApiKeyScope[];
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  createdAt: Date;
  deletedAt: Date | null;
}

export interface CreateApiKeyData {
  workspaceId: string;
  userId: string;
  name: string;
  keyHash: string;
  prefix: string;
  scopes: ApiKeyScope[];
  expiresAt?: Date;
}

export interface VerificationTokenRecord {
  userId: string;
  token: string;
  expiresAt: Date;
}

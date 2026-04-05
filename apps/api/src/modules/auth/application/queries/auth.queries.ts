import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IUserRepository, UserRecord, ApiKeyRecord } from "../../domain/user.repository.interface.js";
import { NotFoundError } from "@repo/errors";

// ─── GetCurrentUser ───────────────────────────────────────────────────────────

export interface GetCurrentUserQuery {
  userId: string;
}

export interface CurrentUserDto {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerifiedAt: string | null;
  createdAt: string;
}

@injectable()
export class GetCurrentUserHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
  ) {}

  async execute(query: GetCurrentUserQuery): Promise<CurrentUserDto> {
    const user = await this.users.findById(query.userId);

    if (!user) throw new NotFoundError("User", query.userId);

    return toCurrentUserDto(user);
  }
}

// ─── ListApiKeys ──────────────────────────────────────────────────────────────

export interface ListApiKeysQuery {
  workspaceId: string;
}

export interface ApiKeyDto {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

@injectable()
export class ListApiKeysHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
  ) {}

  async execute(query: ListApiKeysQuery): Promise<ApiKeyDto[]> {
    const keys = await this.users.listApiKeys(query.workspaceId);
    return keys
      .filter((k: ApiKeyRecord) => !k.deletedAt)
      .map(toApiKeyDto);
  }
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function toCurrentUserDto(u: UserRecord): CurrentUserDto {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    avatarUrl: u.avatarUrl,
    emailVerifiedAt: u.emailVerifiedAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  };
}

function toApiKeyDto(k: ApiKeyRecord): ApiKeyDto {
  return {
    id: k.id,
    name: k.name,
    prefix: k.prefix,
    scopes: k.scopes,
    expiresAt: k.expiresAt?.toISOString() ?? null,
    lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
    createdAt: k.createdAt.toISOString(),
  };
}

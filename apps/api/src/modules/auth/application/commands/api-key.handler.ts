import { injectable, inject } from "tsyringe";
import { randomBytes, createHash } from "crypto";
import type { IEventBus } from "@repo/events";
import { ApiKeyScope } from "@repo/types";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IUserRepository, ApiKeyRecord } from "../../domain/user.repository.interface.js";
import { ApiKeyCreatedEvent, ApiKeyRevokedEvent } from "../../domain/auth.events.js";
import { ApiKeyLimitReachedError } from "../../domain/auth.errors.js";
import { NotFoundError, ForbiddenError } from "@repo/errors";

const API_KEY_PREFIX = "cros_";
const API_KEY_LIMIT = 10;

// ─── Create API Key ───────────────────────────────────────────────────────────

export interface CreateApiKeyCommand {
  workspaceId: string;
  userId: string;
  name: string;
  scopes: ApiKeyScope[];
  expiresAt?: Date;
}

export interface CreateApiKeyResult {
  /** Raw key — shown ONCE only. Not stored. */
  rawKey: string;
  apiKey: ApiKeyRecord;
}

@injectable()
export class CreateApiKeyHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CreateApiKeyCommand): Promise<CreateApiKeyResult> {
    const existing = await this.users.listApiKeys(cmd.workspaceId);
    const active = existing.filter((k: ApiKeyRecord) => !k.deletedAt);

    if (active.length >= API_KEY_LIMIT) {
      throw new ApiKeyLimitReachedError(API_KEY_LIMIT);
    }

    // Generate: cros_<random-32-bytes-hex>
    const rawKey = `${API_KEY_PREFIX}${randomBytes(32).toString("hex")}`;
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const prefix = rawKey.slice(-4);

    const apiKey = await this.users.createApiKey({
      workspaceId: cmd.workspaceId,
      userId: cmd.userId,
      name: cmd.name,
      keyHash,
      prefix,
      scopes: cmd.scopes,
      expiresAt: cmd.expiresAt,
    });

    await this.events.publish(
      new ApiKeyCreatedEvent(apiKey.id, cmd.workspaceId, cmd.name),
    );

    return { rawKey, apiKey };
  }
}

// ─── Revoke API Key ───────────────────────────────────────────────────────────

export interface RevokeApiKeyCommand {
  apiKeyId: string;
  workspaceId: string;
  requestingUserId: string;
}

@injectable()
export class RevokeApiKeyHandler {
  constructor(
    @inject(TOKENS.UserRepository) private readonly users: IUserRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: RevokeApiKeyCommand): Promise<void> {
    const keys = await this.users.listApiKeys(cmd.workspaceId);
    const key = keys.find((k: ApiKeyRecord) => k.id === cmd.apiKeyId);

    if (!key || key.workspaceId !== cmd.workspaceId) {
      throw new NotFoundError("ApiKey", cmd.apiKeyId);
    }

    if (key.deletedAt) {
      throw new NotFoundError("ApiKey", cmd.apiKeyId);
    }

    await this.users.revokeApiKey(cmd.apiKeyId);
    await this.events.publish(new ApiKeyRevokedEvent(cmd.apiKeyId, cmd.workspaceId));
  }
}

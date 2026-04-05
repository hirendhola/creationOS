import { injectable, inject } from "tsyringe";
import type { IEventBus } from "@repo/events";
import { ActorProviderType } from "@repo/types";
import { TOKENS } from "../../../../shared/tokens.js";
import type {
  IActorRepository,
  ActorRecord,
  UpsertActorData,
} from "../../domain/actor.repository.interface.js";
import {
  ActorCreatedEvent,
  ActorUpdatedEvent,
  ActorCatalogSyncedEvent,
  ActorDeletedEvent,
} from "../../domain/actor.events.js";
import { ActorNotFoundError, ActorSyncFailedError } from "../../domain/actor.errors.js";

// ─── SyncActorCatalog ─────────────────────────────────────────────────────────

export interface SyncActorCatalogCommand {
  workspaceId: string;
}

/** HeyGen client interface — injected via TOKENS.HeyGenClient */
interface IHeyGenClient {
  listAvatars(): Promise<HeyGenAvatar[]>;
}

interface HeyGenAvatar {
  avatar_id: string;
  avatar_name: string;
  preview_image_url?: string;
  preview_video_url?: string;
  gender?: string;
}

@injectable()
export class SyncActorCatalogHandler {
  constructor(
    @inject(TOKENS.ActorRepository) private readonly actors: IActorRepository,
    @inject(TOKENS.HeyGenClient) private readonly heygen: IHeyGenClient,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: SyncActorCatalogCommand): Promise<{ synced: number }> {
    let avatars: HeyGenAvatar[];
    try {
      avatars = await this.heygen.listAvatars();
    } catch (err) {
      throw new ActorSyncFailedError(err instanceof Error ? err.message : "Unknown error");
    }

    let synced = 0;
    for (const avatar of avatars) {
      await this.actors.upsert({
        name: avatar.avatar_name,
        providerType: ActorProviderType.HEYGEN,
        providerId: avatar.avatar_id,
        thumbnailUrl: avatar.preview_image_url,
        previewVideoUrl: avatar.preview_video_url,
        isCustom: false,
        metadata: { source: "heygen_sync" },
      });
      synced++;
    }

    await this.events.publish(
      new ActorCatalogSyncedEvent(cmd.workspaceId, synced),
    );

    return { synced };
  }
}

// ─── CreateCustomActor ────────────────────────────────────────────────────────

export interface CreateCustomActorCommand {
  workspaceId: string;
  name: string;
  providerType: ActorProviderType;
  providerId: string;
  thumbnailUrl?: string;
  previewVideoUrl?: string;
  metadata?: Record<string, unknown>;
}

@injectable()
export class CreateCustomActorHandler {
  constructor(
    @inject(TOKENS.ActorRepository) private readonly actors: IActorRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CreateCustomActorCommand): Promise<ActorRecord> {
    const actor = await this.actors.upsert({
      workspaceId: cmd.workspaceId,
      name: cmd.name,
      providerType: cmd.providerType,
      providerId: cmd.providerId,
      thumbnailUrl: cmd.thumbnailUrl,
      previewVideoUrl: cmd.previewVideoUrl,
      isCustom: true,
      metadata: cmd.metadata ?? {},
    });

    await this.events.publish(new ActorCreatedEvent(actor.id, cmd.workspaceId));
    return actor;
  }
}

// ─── DeleteActor ──────────────────────────────────────────────────────────────

export interface DeleteActorCommand {
  actorId: string;
  workspaceId: string;
}

@injectable()
export class DeleteActorHandler {
  constructor(
    @inject(TOKENS.ActorRepository) private readonly actors: IActorRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: DeleteActorCommand): Promise<void> {
    const actor = await this.actors.findById(cmd.actorId);
    if (!actor) throw new ActorNotFoundError(cmd.actorId);

    await this.actors.softDelete(cmd.actorId);
    await this.events.publish(new ActorDeletedEvent(cmd.actorId));
  }
}

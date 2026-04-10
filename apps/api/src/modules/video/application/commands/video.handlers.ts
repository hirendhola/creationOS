import { injectable, inject } from "tsyringe";
import type { IEventBus } from "@repo/events";
import { VideoStatus, AspectRatio } from "@repo/types";
import { TOKENS } from "../../../../shared/tokens.js";
import type {
  IVideoRepository,
  IVideoGenerator,
  VideoRecord,
} from "../../domain/video.repository.interface.js";
import {
  VideoCreatedEvent,
  VideoGenerationQueuedEvent,
  VideoReadyEvent,
  VideoFailedEvent,
  VideoDeletedEvent,
} from "../../domain/video.events.js";
import {
  VideoNotFoundError,
  VideoAlreadyProcessingError,
  VideoGenerationFailedError,
} from "../../domain/video.errors.js";
import type { IActorRepository } from "../../../actor/domain/actor.repository.interface.js";
import type { IScriptRepository } from "../../../script/domain/script.repository.interface.js";
import { ActorNotFoundError } from "../../../actor/domain/actor.errors.js";
import { ScriptNotFoundError } from "../../../script/domain/script.errors.js";
import type { PrismaClient } from "@prisma/client";

// ─── CreateVideo ──────────────────────────────────────────────────────────────

export interface CreateVideoCommand {
  workspaceId: string;
  campaignId: string;
  scriptId: string;
  actorId: string;
  title: string;
  aspectRatio: AspectRatio;
}

@injectable()
export class CreateVideoHandler {
  constructor(
    @inject(TOKENS.VideoRepository) private readonly videos: IVideoRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CreateVideoCommand): Promise<VideoRecord> {
    const video = await this.videos.create({
      workspaceId: cmd.workspaceId,
      campaignId: cmd.campaignId,
      scriptId: cmd.scriptId,
      actorId: cmd.actorId,
      title: cmd.title,
      aspectRatio: cmd.aspectRatio,
    });

    await this.events.publish(new VideoCreatedEvent(video.id, cmd.workspaceId));
    return video;
  }
}

// ─── GenerateVideo ────────────────────────────────────────────────────────────

export interface GenerateVideoCommand {
  videoId: string;
  workspaceId: string;
}

@injectable()
export class GenerateVideoHandler {
  constructor(
    @inject(TOKENS.VideoRepository) private readonly videos: IVideoRepository,
    @inject(TOKENS.ActorRepository) private readonly actors: IActorRepository,
    @inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository,
    @inject(TOKENS.VideoGenerator) private readonly generator: IVideoGenerator,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
    @inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient,
  ) {}

  async execute(cmd: GenerateVideoCommand): Promise<VideoRecord> {
    const video = await this.videos.findById(cmd.videoId);
    if (!video || video.workspaceId !== cmd.workspaceId) {
      throw new VideoNotFoundError(cmd.videoId);
    }

    if (video.status === VideoStatus.QUEUED || video.status === VideoStatus.PROCESSING) {
      throw new VideoAlreadyProcessingError();
    }

    const actor = await this.actors.findById(video.actorId);
    if (!actor) throw new ActorNotFoundError(video.actorId);

    const script = await this.scripts.findById(video.scriptId);
    if (!script) throw new ScriptNotFoundError(video.scriptId);

    let jobResult;
    try {
      jobResult = await this.generator.generateAvatar({
        actorProviderId: actor.providerId,
        scriptBody: script.body,
        aspectRatio: video.aspectRatio,
      });
    } catch (err) {
      await this.videos.update(cmd.videoId, {
        status: VideoStatus.FAILED,
        errorMessage: err instanceof Error ? err.message : "Generation error",
      });
      throw new VideoGenerationFailedError(
        err instanceof Error ? err.message : "Unknown error",
      );
    }

    const updated = await this.videos.update(cmd.videoId, {
      status: VideoStatus.QUEUED,
      heygenTaskId: jobResult.jobId,
    });

    // ── B2: Deduct one credit atomically ─────────────────────────────────────
    await this.prisma.videoCredit.upsert({
      where: { workspaceId: cmd.workspaceId },
      create: {
        workspaceId: cmd.workspaceId,
        totalCredits: 0,
        purchasedCredits: 0,
        usedCredits: 1,
      },
      update: { usedCredits: { increment: 1 } },
    });

    await this.events.publish(
      new VideoGenerationQueuedEvent(video.id, cmd.workspaceId, jobResult.jobId),
    );

    return updated;
  }
}

// ─── UpdateVideoStatus (called by worker) ─────────────────────────────────────

export interface UpdateVideoStatusCommand {
  videoId: string;
  status: VideoStatus;
  storageKey?: string;
  thumbnailKey?: string;
  durationSeconds?: number;
  errorMessage?: string;
}

@injectable()
export class UpdateVideoStatusHandler {
  constructor(
    @inject(TOKENS.VideoRepository) private readonly videos: IVideoRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: UpdateVideoStatusCommand): Promise<VideoRecord> {
    const video = await this.videos.findById(cmd.videoId);
    if (!video) throw new VideoNotFoundError(cmd.videoId);

    const updated = await this.videos.update(cmd.videoId, {
      status: cmd.status,
      storageKey: cmd.storageKey ?? video.storageKey,
      thumbnailKey: cmd.thumbnailKey ?? video.thumbnailKey,
      durationSeconds: cmd.durationSeconds ?? video.durationSeconds,
      errorMessage: cmd.errorMessage ?? video.errorMessage,
    });

    if (cmd.status === VideoStatus.READY && cmd.storageKey) {
      await this.events.publish(
        new VideoReadyEvent(video.id, video.workspaceId, cmd.storageKey),
      );
    } else if (cmd.status === VideoStatus.FAILED) {
      await this.events.publish(
        new VideoFailedEvent(video.id, cmd.errorMessage ?? "Unknown failure"),
      );
    }

    return updated;
  }
}

// ─── DeleteVideo ──────────────────────────────────────────────────────────────

@injectable()
export class DeleteVideoHandler {
  constructor(
    @inject(TOKENS.VideoRepository) private readonly videos: IVideoRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute({ videoId, workspaceId }: { videoId: string; workspaceId: string }): Promise<void> {
    const video = await this.videos.findById(videoId);
    if (!video || video.workspaceId !== workspaceId) throw new VideoNotFoundError(videoId);

    await this.videos.softDelete(videoId);
    await this.events.publish(new VideoDeletedEvent(videoId));
  }
}

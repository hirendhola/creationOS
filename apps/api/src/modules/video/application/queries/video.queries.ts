import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IVideoRepository, IVideoStorage, VideoRecord } from "../../domain/video.repository.interface.js";
import { VideoNotFoundError } from "../../domain/video.errors.js";
import type { VideoStatus, AspectRatio } from "@repo/types";

export interface VideoDto {
  id: string;
  workspaceId: string;
  campaignId: string;
  scriptId: string;
  actorId: string;
  title: string;
  status: VideoStatus;
  aspectRatio: AspectRatio;
  durationSeconds: number | null;
  heygenTaskId: string | null;
  downloadUrl: string | null;
  thumbnailUrl: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

@injectable()
export class GetVideoHandler {
  constructor(
    @inject(TOKENS.VideoRepository) private readonly videos: IVideoRepository,
    @inject(TOKENS.VideoStorage) private readonly storage: IVideoStorage,
  ) {}

  async execute({ videoId, workspaceId }: { videoId: string; workspaceId: string }): Promise<VideoDto> {
    const video = await this.videos.findById(videoId);
    if (!video || video.workspaceId !== workspaceId) throw new VideoNotFoundError(videoId);
    return toVideoDto(video, this.storage);
  }
}

@injectable()
export class ListVideosHandler {
  constructor(
    @inject(TOKENS.VideoRepository) private readonly videos: IVideoRepository,
    @inject(TOKENS.VideoStorage) private readonly storage: IVideoStorage,
  ) {}

  async execute({ workspaceId, campaignId, status, limit, offset }: {
    workspaceId: string;
    campaignId?: string;
    status?: VideoStatus;
    limit?: number;
    offset?: number;
  }): Promise<VideoDto[]> {
    const list = await this.videos.findByWorkspace(workspaceId, { campaignId, status, limit, offset });
    return Promise.all(list.map((v) => toVideoDto(v, this.storage)));
  }
}

async function toVideoDto(v: VideoRecord, storage: IVideoStorage): Promise<VideoDto> {
  const downloadUrl = v.storageKey
    ? await storage.getSignedDownloadUrl(v.storageKey, 3600)
    : null;
  const thumbnailUrl = v.thumbnailKey
    ? await storage.getSignedDownloadUrl(v.thumbnailKey, 3600)
    : null;

  return {
    id: v.id,
    workspaceId: v.workspaceId,
    campaignId: v.campaignId,
    scriptId: v.scriptId,
    actorId: v.actorId,
    title: v.title,
    status: v.status,
    aspectRatio: v.aspectRatio,
    durationSeconds: v.durationSeconds,
    heygenTaskId: v.heygenTaskId,
    downloadUrl,
    thumbnailUrl,
    errorMessage: v.errorMessage,
    createdAt: v.createdAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  };
}

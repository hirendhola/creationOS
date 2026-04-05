import type { VideoStatus, AspectRatio } from "@repo/types";

export interface IVideoRepository {
  findById(id: string): Promise<VideoRecord | null>;
  findByWorkspace(workspaceId: string, filters?: VideoFilters): Promise<VideoRecord[]>;
  findByCampaign(campaignId: string): Promise<VideoRecord[]>;
  create(data: CreateVideoData): Promise<VideoRecord>;
  update(id: string, data: Partial<UpdateVideoData>): Promise<VideoRecord>;
  softDelete(id: string): Promise<void>;
}

/** Port for video generation (HeyGen adapter implements this) */
export interface IVideoGenerator {
  generateAvatar(params: AvatarGenerationParams): Promise<GenerationJobResult>;
  getJobStatus(jobId: string): Promise<GenerationJobStatus>;
  cancelJob(jobId: string): Promise<void>;
}

/** Port for video file storage (R2 adapter implements this) */
export interface IVideoStorage {
  getSignedDownloadUrl(key: string, expiresInSeconds?: number): Promise<string>;
  deleteFile(key: string): Promise<void>;
}

// ─── Value types ──────────────────────────────────────────────────────────────

export interface VideoRecord {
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
  storageKey: string | null;
  thumbnailKey: string | null;
  errorMessage: string | null;
  renderMetadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateVideoData {
  workspaceId: string;
  campaignId: string;
  scriptId: string;
  actorId: string;
  title: string;
  aspectRatio: AspectRatio;
}

export interface UpdateVideoData {
  title: string;
  status: VideoStatus;
  heygenTaskId: string | null;
  storageKey: string | null;
  thumbnailKey: string | null;
  durationSeconds: number | null;
  errorMessage: string | null;
  renderMetadata: Record<string, unknown>;
}

export interface VideoFilters {
  status?: VideoStatus;
  campaignId?: string;
  limit?: number;
  offset?: number;
}

export interface AvatarGenerationParams {
  actorProviderId: string;
  scriptBody: string;
  aspectRatio: AspectRatio;
  voiceId?: string;
}

export interface GenerationJobResult {
  jobId: string;
  estimatedSeconds?: number;
}

export interface GenerationJobStatus {
  jobId: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  videoUrl?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  errorMessage?: string;
}

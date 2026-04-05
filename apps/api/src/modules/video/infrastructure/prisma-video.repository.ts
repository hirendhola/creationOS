import { injectable, inject } from "tsyringe";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { TOKENS } from "../../../shared/tokens.js";
import type {
  IVideoRepository,
  VideoRecord,
  CreateVideoData,
  UpdateVideoData,
  VideoFilters,
} from "../domain/video.repository.interface.js";
import type { VideoStatus, AspectRatio } from "@repo/types";

type PrismaVideo = {
  id: string; workspaceId: string; campaignId: string; scriptId: string; actorId: string;
  title: string; status: string; aspectRatio: string; durationSeconds: number | null;
  heygenTaskId: string | null; storageKey: string | null; thumbnailKey: string | null;
  errorMessage: string | null; renderMetadata: object;
  createdAt: Date; updatedAt: Date; deletedAt: Date | null;
};

@injectable()
export class PrismaVideoRepository implements IVideoRepository {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<VideoRecord | null> {
    const v = await this.prisma.video.findFirst({ where: { id, deletedAt: null } });
    return v ? toVideoRecord(v) : null;
  }

  async findByWorkspace(workspaceId: string, filters?: VideoFilters): Promise<VideoRecord[]> {
    const rows = await this.prisma.video.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...(filters?.status && { status: filters.status }),
        ...(filters?.campaignId && { campaignId: filters.campaignId }),
      },
      orderBy: { createdAt: "desc" },
      take: filters?.limit ?? 50,
      skip: filters?.offset ?? 0,
    });
    return rows.map(toVideoRecord);
  }

  async findByCampaign(campaignId: string): Promise<VideoRecord[]> {
    const rows = await this.prisma.video.findMany({
      where: { campaignId, deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toVideoRecord);
  }

  async create(data: CreateVideoData): Promise<VideoRecord> {
    const v = await this.prisma.video.create({
      data: {
        id: randomUUID(),
        workspaceId: data.workspaceId,
        campaignId: data.campaignId,
        scriptId: data.scriptId,
        actorId: data.actorId,
        title: data.title,
        status: "DRAFT",
        aspectRatio: data.aspectRatio,
      },
    });
    return toVideoRecord(v);
  }

  async update(id: string, data: Partial<UpdateVideoData>): Promise<VideoRecord> {
    const v = await this.prisma.video.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.heygenTaskId !== undefined && { heygenTaskId: data.heygenTaskId }),
        ...(data.storageKey !== undefined && { storageKey: data.storageKey }),
        ...(data.thumbnailKey !== undefined && { thumbnailKey: data.thumbnailKey }),
        ...(data.durationSeconds !== undefined && { durationSeconds: data.durationSeconds }),
        ...(data.errorMessage !== undefined && { errorMessage: data.errorMessage }),
        ...(data.renderMetadata !== undefined && { renderMetadata: data.renderMetadata as never }),
      },
    });
    return toVideoRecord(v);
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.video.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}

function toVideoRecord(v: PrismaVideo): VideoRecord {
  return {
    id: v.id,
    workspaceId: v.workspaceId,
    campaignId: v.campaignId,
    scriptId: v.scriptId,
    actorId: v.actorId,
    title: v.title,
    status: v.status as VideoStatus,
    aspectRatio: v.aspectRatio as AspectRatio,
    durationSeconds: v.durationSeconds,
    heygenTaskId: v.heygenTaskId,
    storageKey: v.storageKey,
    thumbnailKey: v.thumbnailKey,
    errorMessage: v.errorMessage,
    renderMetadata: v.renderMetadata as Record<string, unknown>,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
    deletedAt: v.deletedAt,
  };
}

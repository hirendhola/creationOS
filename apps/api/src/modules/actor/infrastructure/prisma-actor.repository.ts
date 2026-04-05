import { injectable, inject } from "tsyringe";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { TOKENS } from "../../../shared/tokens.js";
import type {
  IActorRepository,
  ActorRecord,
  UpsertActorData,
  UpdateActorData,
  ActorFilters,
} from "../domain/actor.repository.interface.js";
import type { ActorProviderType, ActorGender, ActorAgeGroup, ActorVibe, ActorSetting } from "@repo/types";

type PrismaActor = {
  id: string; workspaceId: string | null; name: string; providerType: string; providerId: string;
  thumbnailUrl: string | null; previewVideoUrl: string | null;
  gender: string | null; ageGroup: string | null; vibe: string | null; setting: string | null;
  languages: string[]; isCustom: boolean; isActive: boolean; metadata: object;
  createdAt: Date; updatedAt: Date; deletedAt: Date | null;
};

@injectable()
export class PrismaActorRepository implements IActorRepository {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<ActorRecord | null> {
    const a = await this.prisma.actor.findFirst({ where: { id, deletedAt: null } });
    return a ? toActorRecord(a) : null;
  }

  async findByProviderId(providerId: string, provider: ActorProviderType): Promise<ActorRecord | null> {
    const a = await this.prisma.actor.findFirst({
      where: { providerId, providerType: provider, deletedAt: null },
    });
    return a ? toActorRecord(a) : null;
  }

  async list(filters?: ActorFilters): Promise<ActorRecord[]> {
    const rows = await this.prisma.actor.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        ...(filters?.providerType && { providerType: filters.providerType }),
        ...(filters?.gender && { gender: filters.gender }),
        ...(filters?.ageGroup && { ageGroup: filters.ageGroup }),
        ...(filters?.vibe && { vibe: filters.vibe }),
        ...(filters?.setting && { setting: filters.setting }),
        ...(filters?.isCustom !== undefined && { isCustom: filters.isCustom }),
        ...(filters?.workspaceId && {
          OR: [{ workspaceId: filters.workspaceId }, { workspaceId: null }],
        }),
      },
      orderBy: { name: "asc" },
      take: filters?.limit ?? 100,
      skip: filters?.offset ?? 0,
    });
    return rows.map(toActorRecord);
  }

  async findByWorkspace(workspaceId: string): Promise<ActorRecord[]> {
    return this.list({ workspaceId });
  }

  async upsert(data: UpsertActorData): Promise<ActorRecord> {
    const existing = await this.prisma.actor.findFirst({
      where: { providerId: data.providerId, providerType: data.providerType, deletedAt: null },
    });

    if (existing) {
      const updated = await this.prisma.actor.update({
        where: { id: existing.id },
        data: {
          name: data.name,
          ...(data.thumbnailUrl !== undefined && { thumbnailUrl: data.thumbnailUrl }),
          ...(data.previewVideoUrl !== undefined && { previewVideoUrl: data.previewVideoUrl }),
          ...(data.gender !== undefined && { gender: data.gender }),
          ...(data.ageGroup !== undefined && { ageGroup: data.ageGroup }),
          ...(data.vibe !== undefined && { vibe: data.vibe }),
          ...(data.setting !== undefined && { setting: data.setting }),
          ...(data.languages !== undefined && { languages: data.languages }),
          metadata: (data.metadata ?? {}) as never,
        },
      });
      return toActorRecord(updated);
    }

    const created = await this.prisma.actor.create({
      data: {
        id: randomUUID(),
        workspaceId: data.workspaceId ?? null,
        name: data.name,
        providerType: data.providerType,
        providerId: data.providerId,
        thumbnailUrl: data.thumbnailUrl ?? null,
        previewVideoUrl: data.previewVideoUrl ?? null,
        gender: data.gender ?? null,
        ageGroup: data.ageGroup ?? null,
        vibe: data.vibe ?? null,
        setting: data.setting ?? null,
        languages: data.languages ?? [],
        isCustom: data.isCustom ?? false,
        metadata: (data.metadata ?? {}) as never,
      },
    });
    return toActorRecord(created);
  }

  async update(id: string, data: Partial<UpdateActorData>): Promise<ActorRecord> {
    const a = await this.prisma.actor.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.thumbnailUrl !== undefined && { thumbnailUrl: data.thumbnailUrl }),
        ...(data.previewVideoUrl !== undefined && { previewVideoUrl: data.previewVideoUrl }),
        ...(data.gender !== undefined && { gender: data.gender }),
        ...(data.ageGroup !== undefined && { ageGroup: data.ageGroup }),
        ...(data.vibe !== undefined && { vibe: data.vibe }),
        ...(data.setting !== undefined && { setting: data.setting }),
        ...(data.languages !== undefined && { languages: data.languages }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.metadata !== undefined && { metadata: data.metadata as never }),
      },
    });
    return toActorRecord(a);
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.actor.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}

function toActorRecord(a: PrismaActor): ActorRecord {
  return {
    id: a.id,
    workspaceId: a.workspaceId,
    name: a.name,
    providerType: a.providerType as ActorProviderType,
    providerId: a.providerId,
    thumbnailUrl: a.thumbnailUrl,
    previewVideoUrl: a.previewVideoUrl,
    gender: a.gender as ActorGender | null,
    ageGroup: a.ageGroup as ActorAgeGroup | null,
    vibe: a.vibe as ActorVibe | null,
    setting: a.setting as ActorSetting | null,
    languages: a.languages,
    isCustom: a.isCustom,
    isActive: a.isActive,
    metadata: a.metadata as Record<string, unknown>,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    deletedAt: a.deletedAt,
  };
}

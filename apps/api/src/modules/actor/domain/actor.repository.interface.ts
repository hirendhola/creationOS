import type { ActorProviderType, ActorGender, ActorAgeGroup, ActorVibe, ActorSetting } from "@repo/types";

export interface IActorRepository {
  findById(id: string): Promise<ActorRecord | null>;
  findByProviderId(providerId: string, provider: ActorProviderType): Promise<ActorRecord | null>;
  list(filters?: ActorFilters): Promise<ActorRecord[]>;
  findByWorkspace(workspaceId: string): Promise<ActorRecord[]>;
  upsert(data: UpsertActorData): Promise<ActorRecord>;
  update(id: string, data: Partial<UpdateActorData>): Promise<ActorRecord>;
  softDelete(id: string): Promise<void>;
}

// ─── Value types ──────────────────────────────────────────────────────────────

export interface ActorRecord {
  id: string;
  workspaceId: string | null;  // null = global/platform actor
  name: string;
  providerType: ActorProviderType;
  providerId: string;
  thumbnailUrl: string | null;
  previewVideoUrl: string | null;
  gender: ActorGender | null;
  ageGroup: ActorAgeGroup | null;
  vibe: ActorVibe | null;
  setting: ActorSetting | null;
  languages: string[];
  isCustom: boolean;
  isActive: boolean;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface UpsertActorData {
  workspaceId?: string;
  name: string;
  providerType: ActorProviderType;
  providerId: string;
  thumbnailUrl?: string;
  previewVideoUrl?: string;
  gender?: ActorGender;
  ageGroup?: ActorAgeGroup;
  vibe?: ActorVibe;
  setting?: ActorSetting;
  languages?: string[];
  isCustom?: boolean;
  metadata?: Record<string, unknown>;
}

export interface UpdateActorData {
  name: string;
  thumbnailUrl: string | null;
  previewVideoUrl: string | null;
  gender: ActorGender | null;
  ageGroup: ActorAgeGroup | null;
  vibe: ActorVibe | null;
  setting: ActorSetting | null;
  languages: string[];
  isActive: boolean;
  metadata: Record<string, unknown>;
}

export interface ActorFilters {
  providerType?: ActorProviderType;
  gender?: ActorGender;
  ageGroup?: ActorAgeGroup;
  vibe?: ActorVibe;
  setting?: ActorSetting;
  isCustom?: boolean;
  workspaceId?: string;
  limit?: number;
  offset?: number;
}

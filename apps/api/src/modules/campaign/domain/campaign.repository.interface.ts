import { CampaignStatus } from "@repo/types";
import type { CampaignGoal } from "@repo/types";

export const CAMPAIGN_TRANSITIONS: Partial<Record<CampaignStatus, CampaignStatus[]>> = {
  [CampaignStatus.DRAFT]: [CampaignStatus.ACTIVE],
  [CampaignStatus.ACTIVE]: [CampaignStatus.PAUSED, CampaignStatus.ARCHIVED],
  [CampaignStatus.PAUSED]: [CampaignStatus.ACTIVE, CampaignStatus.ARCHIVED],
  [CampaignStatus.ARCHIVED]: [],
};

export function canTransition(from: CampaignStatus, to: CampaignStatus): boolean {
  return (CAMPAIGN_TRANSITIONS[from] ?? []).includes(to);
}

// ─── Repository interface ─────────────────────────────────────────────────────

export interface ICampaignRepository {
  findById(id: string): Promise<CampaignRecord | null>;
  findByWorkspace(workspaceId: string, filters?: CampaignFilters): Promise<CampaignRecord[]>;
  create(data: CreateCampaignData): Promise<CampaignRecord>;
  update(id: string, data: Partial<UpdateCampaignData>): Promise<CampaignRecord>;
  softDelete(id: string): Promise<void>;
}

// ─── Value types ──────────────────────────────────────────────────────────────

export interface CampaignRecord {
  id: string;
  workspaceId: string;
  name: string;
  objective: CampaignGoal;
  status: CampaignStatus;
  targetAudience: Record<string, unknown>;
  metaCampaignId: string | null;
  adAccountId: string | null;
  dailyBudget: number | null;
  totalBudget: number | null;
  startDate: Date | null;
  endDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CreateCampaignData {
  workspaceId: string;
  name: string;
  objective: CampaignGoal;
  adAccountId?: string;
  dailyBudget?: number;
  totalBudget?: number;
  startDate?: Date;
  endDate?: Date;
  targetAudience?: Record<string, unknown>;
}

export interface UpdateCampaignData {
  name: string;
  objective: CampaignGoal;
  status: CampaignStatus;
  targetAudience: Record<string, unknown>;
  adAccountId: string | null;
  dailyBudget: number | null;
  totalBudget: number | null;
  startDate: Date | null;
  endDate: Date | null;
  metaCampaignId: string | null;
}

export interface CampaignFilters {
  status?: CampaignStatus;
  limit?: number;
  offset?: number;
}

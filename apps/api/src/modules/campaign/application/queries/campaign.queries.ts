import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type {
  ICampaignRepository,
  CampaignRecord,
  CampaignFilters,
} from "../../domain/campaign.repository.interface.js";
import { CampaignNotFoundError } from "../../domain/campaign.errors.js";
import type { CampaignStatus, CampaignGoal } from "@repo/types";

// ─── DTO ─────────────────────────────────────────────────────────────────────

export interface CampaignDto {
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
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── GetCampaign ──────────────────────────────────────────────────────────────

export interface GetCampaignQuery {
  campaignId: string;
  workspaceId: string;
}

@injectable()
export class GetCampaignHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
  ) {}

  async execute(query: GetCampaignQuery): Promise<CampaignDto> {
    const campaign = await this.campaigns.findById(query.campaignId);
    if (!campaign || campaign.workspaceId !== query.workspaceId) {
      throw new CampaignNotFoundError(query.campaignId);
    }
    return toCampaignDto(campaign);
  }
}

// ─── ListCampaigns ────────────────────────────────────────────────────────────

export interface ListCampaignsQuery {
  workspaceId: string;
  status?: CampaignStatus;
  limit?: number;
  offset?: number;
}

@injectable()
export class ListCampaignsHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
  ) {}

  async execute(query: ListCampaignsQuery): Promise<CampaignDto[]> {
    const campaigns = await this.campaigns.findByWorkspace(query.workspaceId, {
      status: query.status,
      limit: query.limit,
      offset: query.offset,
    });
    return campaigns.map(toCampaignDto);
  }
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

function toCampaignDto(c: CampaignRecord): CampaignDto {
  return {
    id: c.id,
    workspaceId: c.workspaceId,
    name: c.name,
    objective: c.objective,
    status: c.status,
    targetAudience: c.targetAudience,
    metaCampaignId: c.metaCampaignId,
    adAccountId: c.adAccountId,
    dailyBudget: c.dailyBudget,
    totalBudget: c.totalBudget,
    startDate: c.startDate?.toISOString() ?? null,
    endDate: c.endDate?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

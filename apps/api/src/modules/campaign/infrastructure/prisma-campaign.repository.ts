import { injectable, inject } from "tsyringe";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { TOKENS } from "../../../shared/tokens.js";
import type {
  ICampaignRepository,
  CampaignRecord,
  CreateCampaignData,
  UpdateCampaignData,
  CampaignFilters,
} from "../domain/campaign.repository.interface.js";
import type { CampaignStatus, CampaignGoal } from "@repo/types";

type PrismaCampaign = {
  id: string; workspaceId: string; name: string; objective: string; status: string;
  targetAudience: object; metaCampaignId: string | null; adAccountId: string | null;
  dailyBudget: number | null; totalBudget: number | null;
  startDate: Date | null; endDate: Date | null;
  createdAt: Date; updatedAt: Date; deletedAt: Date | null;
};

@injectable()
export class PrismaCampaignRepository implements ICampaignRepository {
  constructor(
    @inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient,
  ) {}

  async findById(id: string): Promise<CampaignRecord | null> {
    const c = await this.prisma.campaign.findFirst({ where: { id, deletedAt: null } });
    return c ? toCampaignRecord(c) : null;
  }

  async findByWorkspace(
    workspaceId: string,
    filters?: CampaignFilters,
  ): Promise<CampaignRecord[]> {
    const rows = await this.prisma.campaign.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...(filters?.status && { status: filters.status }),
      },
      orderBy: { createdAt: "desc" },
      take: filters?.limit ?? 50,
      skip: filters?.offset ?? 0,
    });
    return rows.map(toCampaignRecord);
  }

  async create(data: CreateCampaignData): Promise<CampaignRecord> {
    const c = await this.prisma.campaign.create({
      data: {
        id: randomUUID(),
        workspaceId: data.workspaceId,
        name: data.name,
        objective: data.objective,
        status: "DRAFT",
        adAccountId: data.adAccountId ?? null,
        dailyBudget: data.dailyBudget ?? null,
        totalBudget: data.totalBudget ?? null,
        startDate: data.startDate ?? null,
        endDate: data.endDate ?? null,
        targetAudience: (data.targetAudience ?? {}) as never,
      },
    });
    return toCampaignRecord(c);
  }

  async update(id: string, data: Partial<UpdateCampaignData>): Promise<CampaignRecord> {
    const c = await this.prisma.campaign.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.objective !== undefined && { objective: data.objective }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.targetAudience !== undefined && { targetAudience: data.targetAudience as never }),
        ...(data.adAccountId !== undefined && { adAccountId: data.adAccountId }),
        ...(data.dailyBudget !== undefined && { dailyBudget: data.dailyBudget }),
        ...(data.totalBudget !== undefined && { totalBudget: data.totalBudget }),
        ...(data.startDate !== undefined && { startDate: data.startDate }),
        ...(data.endDate !== undefined && { endDate: data.endDate }),
        ...(data.metaCampaignId !== undefined && { metaCampaignId: data.metaCampaignId }),
      },
    });
    return toCampaignRecord(c);
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.campaign.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}

function toCampaignRecord(c: PrismaCampaign): CampaignRecord {
  return {
    id: c.id,
    workspaceId: c.workspaceId,
    name: c.name,
    objective: c.objective as CampaignGoal,
    status: c.status as CampaignStatus,
    targetAudience: c.targetAudience as Record<string, unknown>,
    metaCampaignId: c.metaCampaignId,
    adAccountId: c.adAccountId,
    dailyBudget: c.dailyBudget,
    totalBudget: c.totalBudget,
    startDate: c.startDate,
    endDate: c.endDate,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    deletedAt: c.deletedAt,
  };
}

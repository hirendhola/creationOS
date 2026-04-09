import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { BatchJobNotFoundError } from "../../domain/batch.errors.js";

// ─── GetBatchJob ──────────────────────────────────────────────────────────────

export interface GetBatchJobQuery {
  batchJobId: string;
  workspaceId: string;
}

@injectable()
export class GetBatchJobHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetBatchJobQuery) {
    const job = await this.prisma.batchJob.findFirst({
      where: { id: query.batchJobId, workspaceId: query.workspaceId },
      include: { batchItems: { orderBy: { status: "asc" } } },
    });

    if (!job) throw new BatchJobNotFoundError(query.batchJobId);
    return job;
  }
}

// ─── ListBatchJobs ────────────────────────────────────────────────────────────

export interface ListBatchJobsQuery {
  workspaceId: string;
  campaignId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

@injectable()
export class ListBatchJobsHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: ListBatchJobsQuery) {
    return this.prisma.batchJob.findMany({
      where: {
        workspaceId: query.workspaceId,
        ...(query.campaignId && { campaignId: query.campaignId }),
        ...(query.status && { status: query.status as never }),
      },
      orderBy: { createdAt: "desc" },
      take: query.limit ?? 20,
      skip: query.offset ?? 0,
    });
  }
}

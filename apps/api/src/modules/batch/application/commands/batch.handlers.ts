import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { BatchJobNotFoundError, BatchJobNotCancelableError, BatchItemLimitExceededError } from "../../domain/batch.errors.js";
import { BatchJobStatus, BatchItemStatus } from "@repo/types";
import { randomUUID } from "crypto";

const MAX_BATCH_ITEMS = 500;

// ─── CreateBatchJob ───────────────────────────────────────────────────────────

export interface CreateBatchJobCommand {
  workspaceId: string;
  campaignId: string;
  name: string;
  createdBy: string;
  items: Array<{
    actorId: string;
    scriptData: Record<string, unknown>;
  }>;
}

@injectable()
export class CreateBatchJobHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: CreateBatchJobCommand) {
    if (cmd.items.length > MAX_BATCH_ITEMS) {
      throw new BatchItemLimitExceededError(MAX_BATCH_ITEMS);
    }

    const batchJob = await this.prisma.batchJob.create({
      data: {
        id: randomUUID(),
        workspaceId: cmd.workspaceId,
        campaignId: cmd.campaignId,
        name: cmd.name,
        totalCount: cmd.items.length,
        createdBy: cmd.createdBy,
        status: BatchJobStatus.PENDING,
        batchItems: {
          createMany: {
            data: cmd.items.map((item) => ({
              id: randomUUID(),
              actorId: item.actorId,
              scriptData: item.scriptData,
              status: BatchItemStatus.PENDING,
            })),
          },
        },
      },
      include: { batchItems: true },
    });

    return batchJob;
  }
}

// ─── CancelBatchJob ───────────────────────────────────────────────────────────

export interface CancelBatchJobCommand {
  batchJobId: string;
  workspaceId: string;
}

@injectable()
export class CancelBatchJobHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: CancelBatchJobCommand) {
    const job = await this.prisma.batchJob.findFirst({
      where: { id: cmd.batchJobId, workspaceId: cmd.workspaceId },
    });

    if (!job) throw new BatchJobNotFoundError(cmd.batchJobId);

    const cancellable: string[] = [BatchJobStatus.PENDING, BatchJobStatus.RUNNING, BatchJobStatus.PARTIAL];
    if (!cancellable.includes(job.status)) {
      throw new BatchJobNotCancelableError(job.status);
    }

    await this.prisma.batchJob.update({
      where: { id: cmd.batchJobId },
      data: { status: BatchJobStatus.CANCELED },
    });
  }
}

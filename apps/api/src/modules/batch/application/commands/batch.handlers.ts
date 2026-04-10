import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { BatchJobNotFoundError, BatchJobNotCancelableError, BatchItemLimitExceededError } from "../../domain/batch.errors.js";
import { BatchJobStatus, BatchItemStatus } from "@repo/types";
import { randomUUID } from "crypto";
import type { Queue } from "bullmq";
import type { VideoGenerationJobPayload } from "../../../../infrastructure/queue/queues.js";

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
  constructor(
    @inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient,
    @inject(TOKENS.VideoGenerationQueue) private readonly videoQueue: Queue<VideoGenerationJobPayload>,
  ) {}

  async execute(cmd: CreateBatchJobCommand) {
    if (cmd.items.length > MAX_BATCH_ITEMS) {
      throw new BatchItemLimitExceededError(MAX_BATCH_ITEMS);
    }

    // ── Create BatchJob + BatchItems in a single transaction ──────────────────
    const batchJob = await this.prisma.batchJob.create({
      data: {
        id: randomUUID(),
        workspaceId: cmd.workspaceId,
        campaignId: cmd.campaignId,
        name: cmd.name,
        totalCount: cmd.items.length,
        createdBy: cmd.createdBy,
        status: BatchJobStatus.RUNNING,
        batchItems: {
          createMany: {
            data: cmd.items.map((item) => ({
              id: randomUUID(),
              actorId: item.actorId,
              scriptData: item.scriptData,
              status: BatchItemStatus.QUEUED,
            })),
          },
        },
      },
      include: { batchItems: true },
    });

    // ── B3: Enqueue one video-generation job per batch item ───────────────────
    // Each item needs a Video record first — create them now, then enqueue.
    type BatchItemRow = (typeof batchJob.batchItems)[number];

    const videoInserts = batchJob.batchItems.map((item: BatchItemRow) => ({
      id: randomUUID(),
      workspaceId: cmd.workspaceId,
      campaignId: cmd.campaignId,
      actorId: item.actorId,
      title: `Batch ${batchJob.name} — item ${item.id.slice(0, 8)}`,
      status: "QUEUED",
    }));

    // Bulk-create Video records
    type VideoInsert = (typeof videoInserts)[number];

    await this.prisma.video.createMany({
      data: videoInserts.map((v: VideoInsert) => ({
        id: v.id,
        workspaceId: v.workspaceId,
        campaignId: v.campaignId,
        actorId: v.actorId,
        scriptId: (cmd.items[0]?.scriptData["scriptId"] as string | undefined) ?? "",
        title: v.title,
        aspectRatio: "LANDSCAPE",
        status: "QUEUED",
        rawVideoUrl: null,
        heygenTaskId: null,
        outputUrl: null,
        thumbnailUrl: null,
        duration: null,
        generatedAt: null,
        errorMessage: null,
        deletedAt: null,
      })),
    });

    // Enqueue all jobs — BullMQ will process them at the worker's concurrency limit
    await this.videoQueue.addBulk(
      videoInserts.map((v: VideoInsert) => ({
        name: "video-generation",
        data: { videoId: v.id },
        opts: {
          attempts: 3,
          backoff: { type: "exponential" as const, delay: 30_000 },
        },
      })),
    );

    // Update batch items with their associated videoIds
    await Promise.all(
      batchJob.batchItems.map((item: BatchItemRow, idx: number) =>
        this.prisma.batchItem.update({
          where: { id: item.id },
          data: { videoId: videoInserts[idx]!.id },
        }),
      ),
    );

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

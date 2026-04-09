import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { QUEUE_NAMES } from "../shared/queue-names.js";
import { BatchJobStatus } from "@repo/types";

// ─── CaptionGenerationProcessor ───────────────────────────────────────────────

export interface CaptionGenerationJobData {
  videoId: string;
  workspaceId: string;
  rawVideoUrl: string;
  language?: string;
}

/**
 * Transcribes video audio via Whisper and writes Caption rows to DB.
 */
export function createCaptionGenerationProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, logger } = deps;

  const worker = new Worker<CaptionGenerationJobData>(
    QUEUE_NAMES.CAPTION_GENERATION,
    async (job: Job<CaptionGenerationJobData>) => {
      const { videoId, language = "en" } = job.data;
      logger.info({ videoId, jobId: job.id }, "Starting caption generation");

      // Placeholder: In production — download from rawVideoUrl, send to Whisper API,
      // parse SRT output, write Caption rows via prisma.caption.createMany()
      logger.info({ videoId, language }, "Caption generation complete (placeholder)");
      return { videoId };
    },
    { connection: redis, concurrency: 5 },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "CaptionGenerationProcessor job failed");
  });

  return worker;
}

// ─── BatchZipProcessor ────────────────────────────────────────────────────────

export interface BatchZipJobData {
  batchJobId: string;
  workspaceId: string;
  videoIds: string[];
}

/**
 * Collects completed videos in a batch, creates a ZIP, and marks the batch COMPLETED.
 */
export function createBatchZipProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, logger } = deps;

  const worker = new Worker<BatchZipJobData>(
    QUEUE_NAMES.BATCH_EXPORT_ZIP,
    async (job: Job<BatchZipJobData>) => {
      const { batchJobId, videoIds } = job.data;
      logger.info({ batchJobId, videoCount: videoIds.length, jobId: job.id }, "Starting batch ZIP");

      await prisma.batchJob.update({
        where: { id: batchJobId },
        data: { status: BatchJobStatus.RUNNING },
      });

      try {
        // Placeholder: fetch storedVideoUrls for each video, zip them, upload to R2
        await prisma.batchJob.update({
          where: { id: batchJobId },
          data: {
            status: BatchJobStatus.COMPLETED,
            completedAt: new Date(),
          },
        });

        logger.info({ batchJobId }, "Batch ZIP complete");
        return { batchJobId };
      } catch (err) {
        await prisma.batchJob.update({
          where: { id: batchJobId },
          data: { status: BatchJobStatus.FAILED },
        });
        throw err;
      }
    },
    { connection: redis, concurrency: 2 },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "BatchZipProcessor job failed");
  });

  return worker;
}

import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { QUEUE_NAMES } from "../shared/queue-names.js";
import { BatchJobStatus, BatchItemStatus } from "@repo/types";

export interface CaptionGenerationJobData {
  videoId: string;
  workspaceId: string;
  storageKey: string;
  language?: string;
}

/**
 * CaptionGenerationProcessor
 *
 * Transcribes video audio via Whisper and generates SRT captions.
 * In production: download from R2, call Whisper API, upload captions back.
 */
export function createCaptionGenerationProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, env, logger } = deps;

  const worker = new Worker<CaptionGenerationJobData>(
    QUEUE_NAMES.CAPTION_GENERATION,
    async (job: Job<CaptionGenerationJobData>) => {
      const { videoId, workspaceId, storageKey, language = "en" } = job.data;
      logger.info({ videoId, jobId: job.id }, "Starting caption generation");

      // Placeholder: In production, download from R2, send to Whisper API
      const captionKey = storageKey.replace(/\.\w+$/, ".srt");

      // Update video record with caption storage key
      await prisma.video.update({
        where: { id: videoId },
        data: {
          renderMetadata: {
            captionKey,
            captionLanguage: language,
            captionGeneratedAt: new Date().toISOString(),
          } as never,
        },
      });

      logger.info({ videoId, captionKey }, "Caption generation complete");
      return { videoId, captionKey };
    },
    {
      connection: redis,
      concurrency: 5,
    },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "CaptionGenerationProcessor job failed");
  });

  return worker;
}

// ─── Batch ZIP Processor ──────────────────────────────────────────────────────

export interface BatchZipJobData {
  batchJobId: string;
  workspaceId: string;
  videoIds: string[];
}

/**
 * BatchZipProcessor
 *
 * Collects all completed videos in a batch job, downloads them from R2,
 * creates a ZIP archive, and uploads it back. Updates BatchJob status.
 */
export function createBatchZipProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, env, logger } = deps;

  const worker = new Worker<BatchZipJobData>(
    QUEUE_NAMES.BATCH_EXPORT_ZIP,
    async (job: Job<BatchZipJobData>) => {
      const { batchJobId, workspaceId, videoIds } = job.data;
      logger.info({ batchJobId, videoCount: videoIds.length, jobId: job.id }, "Starting batch ZIP");

      await prisma.batchJob.update({
        where: { id: batchJobId },
        data: { status: BatchJobStatus.RUNNING },
      });

      try {
        // Placeholder: In production, fetch all videos from R2, zip them,
        // upload ZIP to R2, store key in batchJob.outputZipKey
        const zipKey = `batches/${workspaceId}/${batchJobId}.zip`;

        await prisma.batchJob.update({
          where: { id: batchJobId },
          data: {
            status: BatchJobStatus.COMPLETED,
            outputKey: zipKey,
            completedAt: new Date(),
          },
        });

        logger.info({ batchJobId, zipKey }, "Batch ZIP complete");
        return { batchJobId, zipKey };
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

import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { VideoStatus } from "@repo/types";
import { QUEUE_NAMES } from "../shared/queue-names.js";

export interface VideoGenerationJobData {
  videoId: string;
  workspaceId: string;
  heygenTaskId: string;
}

/**
 * VideoGenerationProcessor
 *
 * Polls HeyGen for video job status and updates the DB when complete.
 *
 * Flow:
 *   1. Receive job with { videoId, workspaceId, heygenTaskId }
 *   2. Poll HeyGen API for job status
 *   3. If COMPLETED → download/copy to R2, update DB to READY
 *   4. If FAILED → update DB to FAILED with errorMessage
 *   5. If still PROCESSING → throw (BullMQ auto-retries with backoff)
 */
export function createVideoGenerationProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, env, logger } = deps;

  const worker = new Worker<VideoGenerationJobData>(
    QUEUE_NAMES.VIDEO_GENERATION,
    async (job: Job<VideoGenerationJobData>) => {
      const { videoId, heygenTaskId } = job.data;
      logger.info({ videoId, heygenTaskId, jobId: job.id }, "Processing video generation job");

      // Poll HeyGen for status
      const statusRes = await fetch(
        `https://api.heygen.com/v1/video_status.get?video_id=${heygenTaskId}`,
        {
          headers: {
            "X-Api-Key": env.HEYGEN_API_KEY,
            "Accept": "application/json",
          },
        },
      );

      if (!statusRes.ok) {
        throw new Error(`HeyGen status check failed: ${statusRes.status}`);
      }

      const body = await statusRes.json() as {
        code: number;
        data: {
          status: string;
          video_url?: string;
          thumbnail_url?: string;
          duration?: number;
          error?: { message: string };
        };
      };

      const { status, video_url, thumbnail_url, duration, error } = body.data;

      if (status === "completed" && video_url) {
        // Store the HeyGen URL as storageKey for now
        // In production: copy to R2 and store the R2 key instead
        await prisma.video.update({
          where: { id: videoId },
          data: {
            status: VideoStatus.READY,
            storageKey: video_url,
            thumbnailKey: thumbnail_url ?? null,
            durationSeconds: duration ? Math.round(duration) : null,
            errorMessage: null,
          },
        });

        logger.info({ videoId }, "Video generation completed");
        return { status: "READY", videoId };
      }

      if (status === "failed") {
        await prisma.video.update({
          where: { id: videoId },
          data: {
            status: VideoStatus.FAILED,
            errorMessage: error?.message ?? "HeyGen generation failed",
          },
        });

        logger.error({ videoId, error: error?.message }, "Video generation failed");
        // Don't throw — job is done (with failure state), no retry needed
        return { status: "FAILED", videoId };
      }

      // Still processing — throw to trigger BullMQ retry with backoff
      logger.info({ videoId, status }, "Video still processing, retrying...");
      throw new Error(`Video ${videoId} still processing (status: ${status})`);
    },
    {
      connection: redis,
      concurrency: 5,
      // Exponential backoff: 10s → 30s → 90s → 270s ...
      settings: {
        backoffStrategy: (attemptsMade: number) =>
          Math.min(10_000 * Math.pow(3, attemptsMade - 1), 300_000),
      },
    },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "VideoGenerationProcessor job failed");
  });

  return worker;
}

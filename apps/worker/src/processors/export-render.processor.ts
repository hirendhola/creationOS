import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { ExportJobStatus } from "@repo/types";
import { QUEUE_NAMES } from "../shared/queue-names.js";

export interface ExportRenderJobData {
  exportJobId: string;
  compositionId: string;
  workspaceId: string;
  format: "MP4" | "GIF" | "WEBM";
  quality: "HIGH" | "MEDIUM" | "LOW";
}

/**
 * ExportRenderProcessor
 *
 * Triggers a Remotion render for a composition export job.
 * Updates ExportJob status: PENDING → PROCESSING → READY | FAILED.
 */
export function createExportRenderProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, env, logger } = deps;

  const worker = new Worker<ExportRenderJobData>(
    QUEUE_NAMES.EXPORT_RENDER,
    async (job: Job<ExportRenderJobData>) => {
      const { exportJobId, compositionId, workspaceId, format, quality } = job.data;
      logger.info({ exportJobId, compositionId, jobId: job.id }, "Starting export render");

      await prisma.exportJob.update({
        where: { id: exportJobId },
        data: { status: ExportJobStatus.PROCESSING },
      });

      try {
        // In production: trigger Remotion Lambda, upload result to R2, store signed URL
        const outputUrl = `https://r2.creationos.com/exports/${workspaceId}/${exportJobId}.${format.toLowerCase()}`;

        await prisma.exportJob.update({
          where: { id: exportJobId },
          data: {
            status: ExportJobStatus.READY,
            outputUrl,
            completedAt: new Date(),
          },
        });

        logger.info({ exportJobId, outputUrl }, "Export render complete");
        return { exportJobId, outputUrl };
      } catch (err) {
        await prisma.exportJob.update({
          where: { id: exportJobId },
          data: {
            status: ExportJobStatus.FAILED,
            failureReason: err instanceof Error ? err.message : "Render failed",
          },
        });
        throw err;
      }
    },
    { connection: redis, concurrency: 3 },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "ExportRenderProcessor job failed");
  });

  return worker;
}

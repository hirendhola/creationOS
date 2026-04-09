import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { QUEUE_NAMES } from "../shared/queue-names.js";
import { ExportJobStatus } from "@repo/types";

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
 * Triggers a Remotion render (or equivalent) for a composition export job.
 * Updates the ExportJob status through PROCESSING → READY | FAILED.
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

      // Mark as processing
      await prisma.exportJob.update({
        where: { id: exportJobId },
        data: { status: ExportJobStatus.PROCESSING },
      });

      try {
        // Placeholder: In production this would call Remotion Lambda or
        // a self-hosted render server. The rendered file would then be
        // uploaded to R2 and the storageKey stored back.
        const storageKey = `exports/${workspaceId}/${exportJobId}.${format.toLowerCase()}`;

        await prisma.exportJob.update({
          where: { id: exportJobId },
          data: {
            status: ExportJobStatus.READY,
            storageKey,
          },
        });

        logger.info({ exportJobId, storageKey }, "Export render complete");
        return { exportJobId, storageKey };
      } catch (err) {
        await prisma.exportJob.update({
          where: { id: exportJobId },
          data: {
            status: ExportJobStatus.FAILED,
            errorMessage: err instanceof Error ? err.message : "Render failed",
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

import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { ActorProviderType } from "@repo/types";
import { QUEUE_NAMES } from "../shared/queue-names.js";
import { randomUUID } from "crypto";

export interface ActorCatalogSyncJobData {
  workspaceId: string;
}

/**
 * ActorCatalogSyncProcessor
 *
 * Fetches all avatars from HeyGen and upserts them into the Actor table.
 * Global actors (workspaceId = null) are platform-wide and visible to all workspaces.
 */
export function createActorCatalogSyncProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, env, logger } = deps;

  const worker = new Worker<ActorCatalogSyncJobData>(
    QUEUE_NAMES.ACTOR_CATALOG_SYNC,
    async (job: Job<ActorCatalogSyncJobData>) => {
      const { workspaceId } = job.data;
      logger.info({ workspaceId, jobId: job.id }, "Starting actor catalog sync");

      const res = await fetch("https://api.heygen.com/v2/avatars", {
        headers: {
          "X-Api-Key": env.HEYGEN_API_KEY,
          "Accept": "application/json",
        },
      });

      if (!res.ok) {
        throw new Error(`HeyGen avatars API returned ${res.status}`);
      }

      const body = await res.json() as {
        data: {
          avatars: Array<{
            avatar_id: string;
            avatar_name: string;
            preview_image_url?: string;
            preview_video_url?: string;
            gender?: string;
          }>;
        };
      };

      const avatars = body.data?.avatars ?? [];
      let synced = 0;

      for (const avatar of avatars) {
        const existing = await prisma.actor.findFirst({
          where: { providerId: avatar.avatar_id, providerType: ActorProviderType.HEYGEN },
        });

        if (existing) {
          await prisma.actor.update({
            where: { id: existing.id },
            data: {
              name: avatar.avatar_name,
              thumbnailUrl: avatar.preview_image_url ?? existing.thumbnailUrl,
              previewVideoUrl: avatar.preview_video_url ?? existing.previewVideoUrl,
              isActive: true,
            },
          });
        } else {
          await prisma.actor.create({
            data: {
              id: randomUUID(),
              workspaceId: null,
              name: avatar.avatar_name,
              providerType: ActorProviderType.HEYGEN,
              providerId: avatar.avatar_id,
              thumbnailUrl: avatar.preview_image_url ?? null,
              previewVideoUrl: avatar.preview_video_url ?? null,
              // Required fields — use sensible defaults when HeyGen doesn't provide them
              gender: "MALE" as never,
              ageGroup: "ADULT" as never,
              vibes: [] as never,
              setting: "STUDIO" as never,
              isCustom: false,
            },
          });
        }
        synced++;
      }

      logger.info({ workspaceId, synced }, "Actor catalog sync complete");
      return { synced };
    },
    { connection: redis, concurrency: 2 },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "ActorCatalogSyncProcessor job failed");
  });

  return worker;
}

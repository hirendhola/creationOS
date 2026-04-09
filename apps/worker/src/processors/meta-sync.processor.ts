import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { AdPlatform } from "@repo/types";
import { QUEUE_NAMES } from "../shared/queue-names.js";

export interface MetaSyncJobData {
  workspaceId: string;
  adAccountId: string;
  campaignId?: string;
  dateFrom: string; // ISO date string e.g. "2024-01-01"
  dateTo: string;
}

/**
 * MetaAdSyncProcessor
 *
 * Fetches ad performance data from Meta Graph API and upserts into
 * AdPerformanceSnapshot. Triggered daily via cron or on-demand per workspace.
 * Meta access token is stored per-workspace in workspace.settings.
 */
export function createMetaSyncProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, logger } = deps;

  const worker = new Worker<MetaSyncJobData>(
    QUEUE_NAMES.META_SYNC,
    async (job: Job<MetaSyncJobData>) => {
      const { workspaceId, adAccountId, dateFrom, dateTo, campaignId } = job.data;
      logger.info({ workspaceId, adAccountId, jobId: job.id }, "Starting Meta ad sync");

      // Fetch per-workspace Meta access token from DB settings JSON
      const workspace = await prisma.workspace.findFirst({
        where: { id: workspaceId },
        select: { settings: true },
      });
      const settings = (workspace?.settings ?? {}) as Record<string, unknown>;
      const metaAccessToken = settings["metaAccessToken"] as string | undefined;

      if (!metaAccessToken) {
        throw new Error(`No Meta access token found for workspace ${workspaceId}`);
      }

      const params = new URLSearchParams({
        fields: "campaign_id,campaign_name,spend,impressions,clicks,reach,cpm,cpc,ctr,purchase_roas",
        time_range: JSON.stringify({ since: dateFrom, until: dateTo }),
        level: "campaign",
        access_token: metaAccessToken,
        ...(campaignId && {
          filtering: JSON.stringify([{ field: "campaign.id", operator: "EQUAL", value: campaignId }]),
        }),
      });

      const url = `https://graph.facebook.com/v20.0/act_${adAccountId}/insights?${params}`;
      const res = await fetch(url);

      if (!res.ok) {
        throw new Error(`Meta Graph API error ${res.status}: ${await res.text()}`);
      }

      const body = await res.json() as {
        data: Array<{
          campaign_id: string;
          campaign_name: string;
          spend: string;
          impressions: string;
          clicks: string;
          reach: string;
          ctr: string;
          purchase_roas?: Array<{ value: string }>;
        }>;
      };

      // Find campaigns in DB to get videoId for the snapshot relation
      let upserted = 0;
      for (const row of body.data) {
        // Find the first video in this campaign for the relation
        const video = await prisma.video.findFirst({
          where: {
            workspaceId,
            campaign: { metaAdAccountId: adAccountId },
          },
          select: { id: true, campaignId: true },
        });

        if (!video) continue;

        await prisma.adPerformanceSnapshot.upsert({
          where: {
            videoId_platform_date: {
              videoId: video.id,
              platform: AdPlatform.META,
              date: new Date(dateFrom),
            },
          },
          create: {
            videoId: video.id,
            campaignId: video.campaignId,
            workspaceId,
            platform: AdPlatform.META,
            date: new Date(dateFrom),
            impressions: parseInt(row.impressions),
            clicks: parseInt(row.clicks),
            ctr: parseFloat(row.ctr),
            hookRate: 0, // populated separately via HeyGen analytics
            spend: parseFloat(row.spend),
            reach: parseInt(row.reach),
            frequency: 1,
          },
          update: {
            impressions: parseInt(row.impressions),
            clicks: parseInt(row.clicks),
            ctr: parseFloat(row.ctr),
            spend: parseFloat(row.spend),
            reach: parseInt(row.reach),
          },
        });
        upserted++;
      }

      logger.info({ workspaceId, adAccountId, upserted }, "Meta sync complete");
      return { upserted };
    },
    { connection: redis, concurrency: 3 },
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "MetaSyncProcessor job failed");
  });

  return worker;
}

import { Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import type { PrismaClient } from "@prisma/client";
import type { Logger } from "@repo/logger";
import type { Env } from "@repo/config";
import { QUEUE_NAMES } from "../shared/queue-names.js";

export interface MetaSyncJobData {
  workspaceId: string;
  adAccountId: string;
  campaignId?: string;
  dateFrom: string; // ISO
  dateTo: string;   // ISO
}

/**
 * MetaAdSyncProcessor
 *
 * Fetches ad performance data from Meta Graph API and writes it to
 * the Analytics table. Triggered daily via a cron or on-demand.
 */
export function createMetaSyncProcessor(deps: {
  redis: Redis;
  prisma: PrismaClient;
  env: Env;
  logger: Logger;
}): Worker {
  const { redis, prisma, env, logger } = deps;

  const worker = new Worker<MetaSyncJobData>(
    QUEUE_NAMES.META_SYNC,
    async (job: Job<MetaSyncJobData>) => {
      const { workspaceId, adAccountId, dateFrom, dateTo, campaignId } = job.data;
      logger.info({ workspaceId, adAccountId, jobId: job.id }, "Starting Meta ad sync");

      // Fetch workspace's Meta access token from DB
      const workspace = await prisma.workspace.findFirst({
        where: { id: workspaceId },
        select: { settings: true },
      });
      const settings = (workspace?.settings ?? {}) as Record<string, unknown>;
      const metaAccessToken = settings["metaAccessToken"] as string | undefined;

      if (!metaAccessToken) {
        throw new Error(`No Meta access token found for workspace ${workspaceId}`);
      }

      // Build Meta Graph API URL
      const params = new URLSearchParams({
        fields: "campaign_id,campaign_name,spend,impressions,clicks,reach,cpm,cpc,ctr,cpp,purchase_roas",
        time_range: JSON.stringify({ since: dateFrom, until: dateTo }),
        level: "campaign",
        access_token: metaAccessToken,
        ...(campaignId && { filtering: JSON.stringify([{ field: "campaign.id", operator: "EQUAL", value: campaignId }]) }),
      });

      const url = `https://graph.facebook.com/v20.0/act_${adAccountId}/insights?${params}`;
      const res = await fetch(url);

      if (!res.ok) {
        const err = await res.text();
        throw new Error(`Meta Graph API error ${res.status}: ${err}`);
      }

      const body = await res.json() as {
        data: Array<{
          campaign_id: string;
          campaign_name: string;
          spend: string;
          impressions: string;
          clicks: string;
          reach: string;
          cpm: string;
          cpc: string;
          ctr: string;
          purchase_roas?: Array<{ value: string }>;
        }>;
      };

      let upserted = 0;
      for (const row of body.data) {
        await prisma.adInsight.upsert({
          where: {
            workspaceId_metaCampaignId_date: {
              workspaceId,
              metaCampaignId: row.campaign_id,
              date: new Date(dateFrom),
            },
          },
          create: {
            workspaceId,
            metaCampaignId: row.campaign_id,
            campaignName: row.campaign_name,
            date: new Date(dateFrom),
            spend: parseFloat(row.spend),
            impressions: parseInt(row.impressions),
            clicks: parseInt(row.clicks),
            reach: parseInt(row.reach),
            cpm: parseFloat(row.cpm),
            cpc: parseFloat(row.cpc),
            ctr: parseFloat(row.ctr),
            roas: row.purchase_roas?.[0]?.value
              ? parseFloat(row.purchase_roas[0].value)
              : null,
          },
          update: {
            spend: parseFloat(row.spend),
            impressions: parseInt(row.impressions),
            clicks: parseInt(row.clicks),
            reach: parseInt(row.reach),
            cpm: parseFloat(row.cpm),
            cpc: parseFloat(row.cpc),
            ctr: parseFloat(row.ctr),
            roas: row.purchase_roas?.[0]?.value
              ? parseFloat(row.purchase_roas[0].value)
              : null,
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

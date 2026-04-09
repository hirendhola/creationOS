import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { InsightType } from "@repo/types";
import { randomUUID } from "crypto";

// ─── GetPerformanceData ───────────────────────────────────────────────────────

export interface GetPerformanceDataQuery {
  workspaceId: string;
  campaignId?: string;
  videoId?: string;
  dateFrom: string;
  dateTo: string;
}

@injectable()
export class GetPerformanceDataHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetPerformanceDataQuery) {
    return this.prisma.adPerformanceSnapshot.findMany({
      where: {
        workspaceId: query.workspaceId,
        ...(query.campaignId && { campaignId: query.campaignId }),
        ...(query.videoId && { videoId: query.videoId }),
        date: {
          gte: new Date(query.dateFrom),
          lte: new Date(query.dateTo),
        },
      },
      orderBy: { date: "asc" },
      include: { video: { select: { id: true, rawVideoUrl: true } } },
    });
  }
}

// ─── GetInsights ──────────────────────────────────────────────────────────────

export interface GetInsightsQuery {
  workspaceId: string;
  type?: InsightType;
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
}

@injectable()
export class GetInsightsHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetInsightsQuery) {
    return this.prisma.insightRecord.findMany({
      where: {
        workspaceId: query.workspaceId,
        ...(query.type && { type: query.type }),
        ...(query.unreadOnly && { isRead: false }),
      },
      orderBy: { generatedAt: "desc" },
      take: query.limit ?? 20,
      skip: query.offset ?? 0,
    });
  }
}

// ─── MarkInsightRead ──────────────────────────────────────────────────────────

export interface MarkInsightReadCommand { insightId: string; workspaceId: string }

@injectable()
export class MarkInsightReadHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: MarkInsightReadCommand) {
    return this.prisma.insightRecord.updateMany({
      where: { id: cmd.insightId, workspaceId: cmd.workspaceId },
      data: { isRead: true },
    });
  }
}

// ─── GenerateInsight (Claude-powered) ────────────────────────────────────────

export interface GenerateInsightCommand {
  workspaceId: string;
  type: InsightType;
  dateFrom: string;
  dateTo: string;
}

@injectable()
export class GenerateInsightHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: GenerateInsightCommand) {
    // Gather performance data
    const snapshots = await this.prisma.adPerformanceSnapshot.findMany({
      where: {
        workspaceId: cmd.workspaceId,
        date: { gte: new Date(cmd.dateFrom), lte: new Date(cmd.dateTo) },
      },
      orderBy: { ctr: "desc" },
      take: 20,
      include: { video: { include: { script: { select: { angle: true, tone: true, hookText: true } } } } },
    });

    // Build a concise summary payload for Claude
    type Snapshot = (typeof snapshots)[number];
    const payload = {
      type: cmd.type,
      period: { from: cmd.dateFrom, to: cmd.dateTo },
      topVideos: snapshots.slice(0, 5).map((s: Snapshot) => ({
        videoId: s.videoId,
        ctr: s.ctr,
        spend: s.spend,
        hookText: (s.video as { script?: { hookText?: string } | null }).script?.hookText,
        angle: (s.video as { script?: { angle?: string } | null }).script?.angle,
        tone: (s.video as { script?: { tone?: string } | null }).script?.tone,
      })),
      summary: {
        totalSpend: snapshots.reduce((a: number, s: Snapshot) => a + s.spend, 0),
        avgCtr: snapshots.length
          ? snapshots.reduce((a: number, s: Snapshot) => a + s.ctr, 0) / snapshots.length
          : 0,
        totalClicks: snapshots.reduce((a: number, s: Snapshot) => a + s.clicks, 0),
        totalImpressions: snapshots.reduce((a: number, s: Snapshot) => a + s.impressions, 0),
      },
    };

    // Store the insight record — Claude generation would be async in production
    const insight = await this.prisma.insightRecord.create({
      data: {
        id: randomUUID(),
        workspaceId: cmd.workspaceId,
        type: cmd.type,
        insight: payload,
        generatedAt: new Date(),
      },
    });

    return insight;
  }
}

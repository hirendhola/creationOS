import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";

// ─── GetNotifications ─────────────────────────────────────────────────────────

export interface GetNotificationsQuery {
  userId: string;
  workspaceId: string;
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
}

@injectable()
export class GetNotificationsHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetNotificationsQuery) {
    return this.prisma.inAppNotification.findMany({
      where: {
        userId: query.userId,
        workspaceId: query.workspaceId,
        ...(query.unreadOnly && { isRead: false }),
      },
      orderBy: { createdAt: "desc" },
      take: query.limit ?? 30,
      skip: query.offset ?? 0,
    });
  }
}

// ─── MarkAllRead ──────────────────────────────────────────────────────────────

export interface MarkAllReadCommand { userId: string; workspaceId: string }

@injectable()
export class MarkAllReadHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: MarkAllReadCommand) {
    const { count } = await this.prisma.inAppNotification.updateMany({
      where: { userId: cmd.userId, workspaceId: cmd.workspaceId, isRead: false },
      data: { isRead: true },
    });
    return { markedRead: count };
  }
}

// ─── GetNotificationPreferences ───────────────────────────────────────────────

export interface GetPreferencesQuery { userId: string }

@injectable()
export class GetNotificationPreferencesHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetPreferencesQuery) {
    return this.prisma.notificationPreference.findUnique({
      where: { userId: query.userId },
    });
  }
}

// ─── UpdateNotificationPreferences ────────────────────────────────────────────

export interface UpdatePreferencesCommand {
  userId: string;
  emailOnVideoReady?: boolean;
  emailOnBatchComplete?: boolean;
  emailOnFailure?: boolean;
  weeklyDigest?: boolean;
  slackWebhookUrl?: string | null;
}

@injectable()
export class UpdateNotificationPreferencesHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: UpdatePreferencesCommand) {
    const { userId, ...data } = cmd;
    return this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { id: randomUUID(), userId, ...data },
      update: data,
    });
  }
}

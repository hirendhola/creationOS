import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { CompositionNotFoundError, ExportJobNotFoundError, CompositionVersionConflictError } from "../domain/editor.errors.js";
import { ExportJobStatus, ExportFormat, ExportQuality, AspectRatio } from "@repo/types";
import { randomUUID } from "crypto";
import type { Queue } from "bullmq";
import type { ExportRenderJobPayload } from "../../../infrastructure/queue/queues.js";

// ─── GetComposition ───────────────────────────────────────────────────────────

export interface GetCompositionQuery { videoId: string; workspaceId: string }

@injectable()
export class GetCompositionHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetCompositionQuery) {
    const comp = await this.prisma.composition.findFirst({
      where: { videoId: query.videoId, workspaceId: query.workspaceId },
    });
    if (!comp) throw new CompositionNotFoundError(query.videoId);
    return comp;
  }
}

// ─── UpdateComposition ────────────────────────────────────────────────────────

export interface UpdateCompositionCommand {
  videoId: string;
  workspaceId: string;
  config: Record<string, unknown>;
  expectedVersion: number;
}

@injectable()
export class UpdateCompositionHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: UpdateCompositionCommand) {
    const comp = await this.prisma.composition.findFirst({
      where: { videoId: cmd.videoId, workspaceId: cmd.workspaceId },
    });
    if (!comp) throw new CompositionNotFoundError(cmd.videoId);

    if (comp.version !== cmd.expectedVersion) {
      throw new CompositionVersionConflictError(cmd.expectedVersion, comp.version);
    }

    // Push current config onto version history (keep last 10)
    const history = Array.isArray(comp.versionHistory) ? comp.versionHistory : [];
    const newHistory = [...history, comp.config].slice(-10);

    return this.prisma.composition.update({
      where: { id: comp.id },
      data: {
        config: cmd.config,
        version: comp.version + 1,
        versionHistory: newHistory,
      },
    });
  }
}

// ─── RequestExport ────────────────────────────────────────────────────────────

export interface RequestExportCommand {
  videoId: string;
  workspaceId: string;
  format: ExportFormat;
  quality: ExportQuality;
  aspectRatio: AspectRatio;
}

@injectable()
export class RequestExportHandler {
  constructor(
    @inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient,
    @inject(TOKENS.ExportRenderQueue) private readonly exportQueue: Queue<ExportRenderJobPayload>,
  ) {}

  async execute(cmd: RequestExportCommand) {
    const comp = await this.prisma.composition.findFirst({
      where: { videoId: cmd.videoId, workspaceId: cmd.workspaceId },
    });
    if (!comp) throw new CompositionNotFoundError(cmd.videoId);

    const exportJob = await this.prisma.exportJob.create({
      data: {
        id: randomUUID(),
        compositionId: comp.id,
        videoId: cmd.videoId,
        workspaceId: cmd.workspaceId,
        format: cmd.format,
        quality: cmd.quality,
        aspectRatio: cmd.aspectRatio,
        status: ExportJobStatus.PENDING,
      },
    });

    // ── B4: Enqueue to export-render queue ───────────────────────────────────
    await this.exportQueue.add("export-render", { exportJobId: exportJob.id }, {
      attempts: 2,
      backoff: { type: "fixed", delay: 60_000 },
    });

    return exportJob;
  }
}

// ─── GetExportJob ─────────────────────────────────────────────────────────────

export interface GetExportJobQuery { exportJobId: string; workspaceId: string }

@injectable()
export class GetExportJobHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetExportJobQuery) {
    const job = await this.prisma.exportJob.findFirst({
      where: { id: query.exportJobId, workspaceId: query.workspaceId },
    });
    if (!job) throw new ExportJobNotFoundError(query.exportJobId);
    return job;
  }
}

// ─── ListExportJobs ───────────────────────────────────────────────────────────

export interface ListExportJobsQuery {
  workspaceId: string;
  videoId?: string;
  limit?: number;
  offset?: number;
}

@injectable()
export class ListExportJobsHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: ListExportJobsQuery) {
    return this.prisma.exportJob.findMany({
      where: {
        workspaceId: query.workspaceId,
        ...(query.videoId && { videoId: query.videoId }),
      },
      orderBy: { createdAt: "desc" },
      take: query.limit ?? 20,
      skip: query.offset ?? 0,
    });
  }
}

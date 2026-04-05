import { injectable, inject } from "tsyringe";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { TOKENS } from "../../../shared/tokens.js";
import type {
  IScriptRepository,
  ScriptRecord,
  CreateScriptData,
  UpdateScriptData,
  ScriptFilters,
  HookRecord,
} from "../domain/script.repository.interface.js";
import type { ScriptStatus, ScriptAngle, Tone } from "@repo/types";

type PrismaScript = {
  id: string; workspaceId: string; campaignId: string; title: string; body: string;
  status: string; angle: string; tone: string; hooks: object; targetDurationSeconds: number;
  promptHash: string | null; generatedByAi: boolean;
  createdAt: Date; updatedAt: Date; deletedAt: Date | null;
};

@injectable()
export class PrismaScriptRepository implements IScriptRepository {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<ScriptRecord | null> {
    const s = await this.prisma.script.findFirst({ where: { id, deletedAt: null } });
    return s ? toScriptRecord(s) : null;
  }

  async findByWorkspace(workspaceId: string, filters?: ScriptFilters): Promise<ScriptRecord[]> {
    const rows = await this.prisma.script.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...(filters?.status && { status: filters.status }),
        ...(filters?.campaignId && { campaignId: filters.campaignId }),
      },
      orderBy: { createdAt: "desc" },
      take: filters?.limit ?? 50,
      skip: filters?.offset ?? 0,
    });
    return rows.map(toScriptRecord);
  }

  async findByCampaign(campaignId: string): Promise<ScriptRecord[]> {
    const rows = await this.prisma.script.findMany({
      where: { campaignId, deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toScriptRecord);
  }

  async create(data: CreateScriptData): Promise<ScriptRecord> {
    const s = await this.prisma.script.create({
      data: {
        id: randomUUID(),
        workspaceId: data.workspaceId,
        campaignId: data.campaignId,
        title: data.title,
        body: data.body,
        status: "DRAFT",
        angle: data.angle,
        tone: data.tone,
        hooks: (data.hooks ?? []) as never,
        targetDurationSeconds: data.targetDurationSeconds ?? 30,
        promptHash: data.promptHash ?? null,
        generatedByAi: data.generatedByAi ?? false,
      },
    });
    return toScriptRecord(s);
  }

  async update(id: string, data: Partial<UpdateScriptData>): Promise<ScriptRecord> {
    const s = await this.prisma.script.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.body !== undefined && { body: data.body }),
        ...(data.angle !== undefined && { angle: data.angle }),
        ...(data.tone !== undefined && { tone: data.tone }),
        ...(data.hooks !== undefined && { hooks: data.hooks as never }),
        ...(data.targetDurationSeconds !== undefined && { targetDurationSeconds: data.targetDurationSeconds }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });
    return toScriptRecord(s);
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.script.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}

function toScriptRecord(s: PrismaScript): ScriptRecord {
  return {
    id: s.id,
    workspaceId: s.workspaceId,
    campaignId: s.campaignId,
    title: s.title,
    body: s.body,
    status: s.status as ScriptStatus,
    angle: s.angle as ScriptAngle,
    tone: s.tone as Tone,
    hooks: (s.hooks as HookRecord[]) ?? [],
    targetDurationSeconds: s.targetDurationSeconds,
    promptHash: s.promptHash,
    generatedByAi: s.generatedByAi,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    deletedAt: s.deletedAt,
  };
}

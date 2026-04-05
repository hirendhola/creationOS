import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type { IScriptRepository, ScriptRecord, HookRecord } from "../../domain/script.repository.interface.js";
import { ScriptNotFoundError } from "../../domain/script.errors.js";
import type { ScriptStatus, ScriptAngle, Tone, HookConfidence } from "@repo/types";

export interface ScriptDto {
  id: string;
  workspaceId: string;
  campaignId: string;
  title: string;
  body: string;
  status: ScriptStatus;
  angle: ScriptAngle;
  tone: Tone;
  hooks: HookDto[];
  targetDurationSeconds: number;
  generatedByAi: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HookDto {
  text: string;
  confidence: HookConfidence;
  rationale: string;
}

@injectable()
export class GetScriptHandler {
  constructor(@inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository) {}

  async execute({ scriptId, workspaceId }: { scriptId: string; workspaceId: string }): Promise<ScriptDto> {
    const script = await this.scripts.findById(scriptId);
    if (!script || script.workspaceId !== workspaceId) throw new ScriptNotFoundError(scriptId);
    return toScriptDto(script);
  }
}

@injectable()
export class ListScriptsHandler {
  constructor(@inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository) {}

  async execute({ workspaceId, campaignId, status, limit, offset }: {
    workspaceId: string;
    campaignId?: string;
    status?: ScriptStatus;
    limit?: number;
    offset?: number;
  }): Promise<ScriptDto[]> {
    const scripts = await this.scripts.findByWorkspace(workspaceId, { campaignId, status, limit, offset });
    return scripts.map(toScriptDto);
  }
}

function toScriptDto(s: ScriptRecord): ScriptDto {
  return {
    id: s.id,
    workspaceId: s.workspaceId,
    campaignId: s.campaignId,
    title: s.title,
    body: s.body,
    status: s.status,
    angle: s.angle,
    tone: s.tone,
    hooks: s.hooks.map((h: HookRecord) => ({ text: h.text, confidence: h.confidence, rationale: h.rationale })),
    targetDurationSeconds: s.targetDurationSeconds,
    generatedByAi: s.generatedByAi,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

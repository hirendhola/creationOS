import type { ScriptStatus, ScriptAngle, Tone, HookConfidence } from "@repo/types";

export interface IScriptRepository {
  findById(id: string): Promise<ScriptRecord | null>;
  findByWorkspace(workspaceId: string, filters?: ScriptFilters): Promise<ScriptRecord[]>;
  findByCampaign(campaignId: string): Promise<ScriptRecord[]>;
  create(data: CreateScriptData): Promise<ScriptRecord>;
  update(id: string, data: Partial<UpdateScriptData>): Promise<ScriptRecord>;
  softDelete(id: string): Promise<void>;
}

/** Port for Claude-powered script generation */
export interface IScriptGenerator {
  generate(params: ScriptGenerationParams): Promise<ScriptGenerationResult>;
}

/** Port for hook scoring (confidence + rationale) */
export interface IHookScorer {
  score(hooks: string[], productContext: string): Promise<ScoredHook[]>;
}

// ─── Value types ──────────────────────────────────────────────────────────────

export interface ScriptRecord {
  id: string;
  workspaceId: string;
  campaignId: string;
  title: string;
  body: string;
  status: ScriptStatus;
  angle: ScriptAngle;
  tone: Tone;
  hooks: HookRecord[];
  targetDurationSeconds: number;
  promptHash: string | null;
  generatedByAi: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface HookRecord {
  text: string;
  confidence: HookConfidence;
  rationale: string;
}

export interface CreateScriptData {
  workspaceId: string;
  campaignId: string;
  title: string;
  body: string;
  angle: ScriptAngle;
  tone: Tone;
  hooks?: HookRecord[];
  targetDurationSeconds?: number;
  promptHash?: string;
  generatedByAi?: boolean;
}

export interface UpdateScriptData {
  title: string;
  body: string;
  angle: ScriptAngle;
  tone: Tone;
  hooks: HookRecord[];
  targetDurationSeconds: number;
  status: ScriptStatus;
}

export interface ScriptFilters {
  status?: ScriptStatus;
  campaignId?: string;
  limit?: number;
  offset?: number;
}

export interface ScriptGenerationParams {
  productName: string;
  productDescription: string;
  targetAudience: string;
  angle: ScriptAngle;
  tone: Tone;
  targetDurationSeconds: number;
  brandVoice?: string;
  exampleAds?: string[];
}

export interface ScriptGenerationResult {
  title: string;
  body: string;
  hooks: HookRecord[];
  promptHash: string;
}

export interface ScoredHook {
  text: string;
  confidence: HookConfidence;
  rationale: string;
}

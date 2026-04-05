import { injectable, inject } from "tsyringe";
import { createHash } from "crypto";
import type { IEventBus } from "@repo/events";
import { ScriptStatus, ScriptAngle, Tone } from "@repo/types";
import { TOKENS } from "../../../../shared/tokens.js";
import type {
  IScriptRepository,
  IScriptGenerator,
  IHookScorer,
  ScriptRecord,
  HookRecord,
} from "../../domain/script.repository.interface.js";
import {
  ScriptGeneratedEvent,
  ScriptUpdatedEvent,
  ScriptLockedEvent,
  ScriptArchivedEvent,
  HooksScoredEvent,
} from "../../domain/script.events.js";
import {
  ScriptNotFoundError,
  ScriptAlreadyLockedError,
  ScriptAlreadyArchivedError,
  ScriptNotDraftError,
} from "../../domain/script.errors.js";

// ─── GenerateScript ───────────────────────────────────────────────────────────

export interface GenerateScriptCommand {
  workspaceId: string;
  campaignId: string;
  productName: string;
  productDescription: string;
  targetAudience: string;
  angle: ScriptAngle;
  tone: Tone;
  targetDurationSeconds: number;
  brandVoice?: string;
  exampleAds?: string[];
}

@injectable()
export class GenerateScriptHandler {
  constructor(
    @inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository,
    @inject(TOKENS.ScriptGenerator) private readonly generator: IScriptGenerator,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: GenerateScriptCommand): Promise<ScriptRecord> {
    const result = await this.generator.generate({
      productName: cmd.productName,
      productDescription: cmd.productDescription,
      targetAudience: cmd.targetAudience,
      angle: cmd.angle,
      tone: cmd.tone,
      targetDurationSeconds: cmd.targetDurationSeconds,
      brandVoice: cmd.brandVoice,
      exampleAds: cmd.exampleAds,
    });

    const script = await this.scripts.create({
      workspaceId: cmd.workspaceId,
      campaignId: cmd.campaignId,
      title: result.title,
      body: result.body,
      angle: cmd.angle,
      tone: cmd.tone,
      hooks: result.hooks,
      targetDurationSeconds: cmd.targetDurationSeconds,
      promptHash: result.promptHash,
      generatedByAi: true,
    });

    await this.events.publish(
      new ScriptGeneratedEvent(script.id, cmd.workspaceId, cmd.campaignId),
    );

    return script;
  }
}

// ─── UpdateScript ─────────────────────────────────────────────────────────────

export interface UpdateScriptCommand {
  scriptId: string;
  workspaceId: string;
  title?: string;
  body?: string;
  angle?: ScriptAngle;
  tone?: Tone;
  hooks?: HookRecord[];
  targetDurationSeconds?: number;
}

@injectable()
export class UpdateScriptHandler {
  constructor(
    @inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: UpdateScriptCommand): Promise<ScriptRecord> {
    const script = await this.scripts.findById(cmd.scriptId);
    if (!script || script.workspaceId !== cmd.workspaceId) {
      throw new ScriptNotFoundError(cmd.scriptId);
    }

    if (script.status === ScriptStatus.LOCKED) throw new ScriptAlreadyLockedError();
    if (script.status === ScriptStatus.ARCHIVED) throw new ScriptAlreadyArchivedError();

    const updated = await this.scripts.update(cmd.scriptId, {
      title: cmd.title ?? script.title,
      body: cmd.body ?? script.body,
      angle: cmd.angle ?? script.angle,
      tone: cmd.tone ?? script.tone,
      hooks: cmd.hooks ?? script.hooks,
      targetDurationSeconds: cmd.targetDurationSeconds ?? script.targetDurationSeconds,
    });

    await this.events.publish(new ScriptUpdatedEvent(script.id, cmd.workspaceId));
    return updated;
  }
}

// ─── LockScript ───────────────────────────────────────────────────────────────

export interface ScriptIdCommand {
  scriptId: string;
  workspaceId: string;
}

@injectable()
export class LockScriptHandler {
  constructor(
    @inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: ScriptIdCommand): Promise<ScriptRecord> {
    const script = await this.scripts.findById(cmd.scriptId);
    if (!script || script.workspaceId !== cmd.workspaceId) {
      throw new ScriptNotFoundError(cmd.scriptId);
    }

    if (script.status !== ScriptStatus.DRAFT) throw new ScriptNotDraftError();

    const updated = await this.scripts.update(cmd.scriptId, { status: ScriptStatus.LOCKED });
    await this.events.publish(new ScriptLockedEvent(script.id, cmd.workspaceId));
    return updated;
  }
}

// ─── ArchiveScript ────────────────────────────────────────────────────────────

@injectable()
export class ArchiveScriptHandler {
  constructor(
    @inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: ScriptIdCommand): Promise<void> {
    const script = await this.scripts.findById(cmd.scriptId);
    if (!script || script.workspaceId !== cmd.workspaceId) {
      throw new ScriptNotFoundError(cmd.scriptId);
    }

    if (script.status === ScriptStatus.ARCHIVED) throw new ScriptAlreadyArchivedError();

    await this.scripts.update(cmd.scriptId, { status: ScriptStatus.ARCHIVED });
    await this.events.publish(new ScriptArchivedEvent(script.id, cmd.workspaceId));
  }
}

// ─── ScoreHooks ───────────────────────────────────────────────────────────────

export interface ScoreHooksCommand {
  scriptId: string;
  workspaceId: string;
  productContext: string;
}

@injectable()
export class ScoreHooksHandler {
  constructor(
    @inject(TOKENS.ScriptRepository) private readonly scripts: IScriptRepository,
    @inject(TOKENS.HookScorer) private readonly scorer: IHookScorer,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: ScoreHooksCommand): Promise<ScriptRecord> {
    const script = await this.scripts.findById(cmd.scriptId);
    if (!script || script.workspaceId !== cmd.workspaceId) {
      throw new ScriptNotFoundError(cmd.scriptId);
    }

    const hookTexts = script.hooks.map((h) => h.text);
    const scored = await this.scorer.score(hookTexts, cmd.productContext);

    const updated = await this.scripts.update(cmd.scriptId, {
      hooks: scored.map((s) => ({
        text: s.text,
        confidence: s.confidence,
        rationale: s.rationale,
      })),
    });

    const topIndex = scored.reduce(
      (best, s, i) =>
        ["HIGH", "MEDIUM", "LOW"].indexOf(s.confidence) <
        ["HIGH", "MEDIUM", "LOW"].indexOf(scored[best]?.confidence ?? "LOW")
          ? i : best,
      0,
    );

    await this.events.publish(new HooksScoredEvent(script.id, topIndex));
    return updated;
  }
}

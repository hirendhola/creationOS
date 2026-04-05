import { injectable, inject } from "tsyringe";
import type { IEventBus } from "@repo/events";
import { CampaignStatus, CampaignGoal } from "@repo/types";
import { TOKENS } from "../../../../shared/tokens.js";
import type {
  ICampaignRepository,
  CampaignRecord,
} from "../../domain/campaign.repository.interface.js";
import { canTransition } from "../../domain/campaign.repository.interface.js";
import {
  CampaignCreatedEvent,
  CampaignUpdatedEvent,
  CampaignLaunchedEvent,
  CampaignPausedEvent,
  CampaignArchivedEvent,
  CampaignDeletedEvent,
} from "../../domain/campaign.events.js";
import {
  CampaignNotFoundError,
  InvalidCampaignTransitionError,
  CampaignNotDraftError,
  CampaignAlreadyArchivedError,
} from "../../domain/campaign.errors.js";
import { ForbiddenError } from "@repo/errors";

// ─── CreateCampaign ───────────────────────────────────────────────────────────

export interface CreateCampaignCommand {
  workspaceId: string;
  name: string;
  objective: CampaignGoal;
  adAccountId?: string;
  dailyBudget?: number;
  totalBudget?: number;
  startDate?: Date;
  endDate?: Date;
  targetAudience?: Record<string, unknown>;
}

@injectable()
export class CreateCampaignHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CreateCampaignCommand): Promise<CampaignRecord> {
    const campaign = await this.campaigns.create({
      workspaceId: cmd.workspaceId,
      name: cmd.name,
      objective: cmd.objective,
      adAccountId: cmd.adAccountId,
      dailyBudget: cmd.dailyBudget,
      totalBudget: cmd.totalBudget,
      startDate: cmd.startDate,
      endDate: cmd.endDate,
      targetAudience: cmd.targetAudience,
    });

    await this.events.publish(
      new CampaignCreatedEvent(campaign.id, cmd.workspaceId, cmd.name),
    );

    return campaign;
  }
}

// ─── UpdateCampaign ───────────────────────────────────────────────────────────

export interface UpdateCampaignCommand {
  campaignId: string;
  workspaceId: string;
  name?: string;
  objective?: CampaignGoal;
  targetAudience?: Record<string, unknown>;
  dailyBudget?: number | null;
  totalBudget?: number | null;
  startDate?: Date | null;
  endDate?: Date | null;
}

@injectable()
export class UpdateCampaignHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: UpdateCampaignCommand): Promise<CampaignRecord> {
    const campaign = await this.campaigns.findById(cmd.campaignId);
    if (!campaign || campaign.workspaceId !== cmd.workspaceId) {
      throw new CampaignNotFoundError(cmd.campaignId);
    }

    if (campaign.status === CampaignStatus.ARCHIVED) {
      throw new CampaignAlreadyArchivedError();
    }

    const updated = await this.campaigns.update(cmd.campaignId, {
      name: cmd.name ?? campaign.name,
      objective: cmd.objective ?? campaign.objective,
      targetAudience: cmd.targetAudience ?? campaign.targetAudience,
      dailyBudget: cmd.dailyBudget !== undefined ? cmd.dailyBudget : campaign.dailyBudget,
      totalBudget: cmd.totalBudget !== undefined ? cmd.totalBudget : campaign.totalBudget,
      startDate: cmd.startDate !== undefined ? cmd.startDate : campaign.startDate,
      endDate: cmd.endDate !== undefined ? cmd.endDate : campaign.endDate,
    });

    await this.events.publish(new CampaignUpdatedEvent(campaign.id, cmd.workspaceId));
    return updated;
  }
}

// ─── LaunchCampaign ───────────────────────────────────────────────────────────

export interface CampaignTransitionCommand {
  campaignId: string;
  workspaceId: string;
}

@injectable()
export class LaunchCampaignHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CampaignTransitionCommand): Promise<CampaignRecord> {
    const campaign = await this.campaigns.findById(cmd.campaignId);
    if (!campaign || campaign.workspaceId !== cmd.workspaceId) {
      throw new CampaignNotFoundError(cmd.campaignId);
    }

    if (!canTransition(campaign.status, CampaignStatus.ACTIVE)) {
      throw new InvalidCampaignTransitionError(campaign.status, CampaignStatus.ACTIVE);
    }

    const updated = await this.campaigns.update(cmd.campaignId, { status: CampaignStatus.ACTIVE });
    await this.events.publish(new CampaignLaunchedEvent(campaign.id, cmd.workspaceId));
    return updated;
  }
}

// ─── PauseCampaign ────────────────────────────────────────────────────────────

@injectable()
export class PauseCampaignHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CampaignTransitionCommand): Promise<CampaignRecord> {
    const campaign = await this.campaigns.findById(cmd.campaignId);
    if (!campaign || campaign.workspaceId !== cmd.workspaceId) {
      throw new CampaignNotFoundError(cmd.campaignId);
    }

    if (!canTransition(campaign.status, CampaignStatus.PAUSED)) {
      throw new InvalidCampaignTransitionError(campaign.status, CampaignStatus.PAUSED);
    }

    const updated = await this.campaigns.update(cmd.campaignId, { status: CampaignStatus.PAUSED });
    await this.events.publish(new CampaignPausedEvent(campaign.id, cmd.workspaceId));
    return updated;
  }
}

// ─── ArchiveCampaign ──────────────────────────────────────────────────────────

@injectable()
export class ArchiveCampaignHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CampaignTransitionCommand): Promise<CampaignRecord> {
    const campaign = await this.campaigns.findById(cmd.campaignId);
    if (!campaign || campaign.workspaceId !== cmd.workspaceId) {
      throw new CampaignNotFoundError(cmd.campaignId);
    }

    if (!canTransition(campaign.status, CampaignStatus.ARCHIVED)) {
      throw new InvalidCampaignTransitionError(campaign.status, CampaignStatus.ARCHIVED);
    }

    const updated = await this.campaigns.update(cmd.campaignId, { status: CampaignStatus.ARCHIVED });
    await this.events.publish(new CampaignArchivedEvent(campaign.id, cmd.workspaceId));
    return updated;
  }
}

// ─── DeleteCampaign ───────────────────────────────────────────────────────────

@injectable()
export class DeleteCampaignHandler {
  constructor(
    @inject(TOKENS.CampaignRepository) private readonly campaigns: ICampaignRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CampaignTransitionCommand): Promise<void> {
    const campaign = await this.campaigns.findById(cmd.campaignId);
    if (!campaign || campaign.workspaceId !== cmd.workspaceId) {
      throw new CampaignNotFoundError(cmd.campaignId);
    }

    if (campaign.status !== CampaignStatus.DRAFT) {
      throw new CampaignNotDraftError();
    }

    await this.campaigns.softDelete(cmd.campaignId);
    await this.events.publish(new CampaignDeletedEvent(campaign.id, cmd.workspaceId));
  }
}

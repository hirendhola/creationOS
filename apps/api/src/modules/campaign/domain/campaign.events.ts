import { DomainEvent } from "@repo/events";

export class CampaignCreatedEvent extends DomainEvent {
  readonly eventType = "CampaignCreatedEvent";
  constructor(
    public readonly campaignId: string,
    public readonly workspaceId: string,
    public readonly name: string,
  ) { super(); }
}

export class CampaignUpdatedEvent extends DomainEvent {
  readonly eventType = "CampaignUpdatedEvent";
  constructor(
    public readonly campaignId: string,
    public readonly workspaceId: string,
  ) { super(); }
}

export class CampaignLaunchedEvent extends DomainEvent {
  readonly eventType = "CampaignLaunchedEvent";
  constructor(
    public readonly campaignId: string,
    public readonly workspaceId: string,
  ) { super(); }
}

export class CampaignPausedEvent extends DomainEvent {
  readonly eventType = "CampaignPausedEvent";
  constructor(
    public readonly campaignId: string,
    public readonly workspaceId: string,
  ) { super(); }
}

export class CampaignArchivedEvent extends DomainEvent {
  readonly eventType = "CampaignArchivedEvent";
  constructor(
    public readonly campaignId: string,
    public readonly workspaceId: string,
  ) { super(); }
}

export class CampaignDeletedEvent extends DomainEvent {
  readonly eventType = "CampaignDeletedEvent";
  constructor(
    public readonly campaignId: string,
    public readonly workspaceId: string,
  ) { super(); }
}

import { DomainEvent } from "@repo/events";

export class ActorCreatedEvent extends DomainEvent {
  readonly eventType = "ActorCreatedEvent";
  constructor(public readonly actorId: string, public readonly workspaceId: string) { super(); }
}

export class ActorUpdatedEvent extends DomainEvent {
  readonly eventType = "ActorUpdatedEvent";
  constructor(public readonly actorId: string) { super(); }
}

export class ActorCatalogSyncedEvent extends DomainEvent {
  readonly eventType = "ActorCatalogSyncedEvent";
  constructor(
    public readonly workspaceId: string,
    public readonly syncedCount: number,
  ) { super(); }
}

export class ActorDeletedEvent extends DomainEvent {
  readonly eventType = "ActorDeletedEvent";
  constructor(public readonly actorId: string) { super(); }
}

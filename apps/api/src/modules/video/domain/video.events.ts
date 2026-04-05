import { DomainEvent } from "@repo/events";

export class VideoCreatedEvent extends DomainEvent {
  readonly eventType = "VideoCreatedEvent";
  constructor(
    public readonly videoId: string,
    public readonly workspaceId: string,
  ) { super(); }
}

export class VideoGenerationQueuedEvent extends DomainEvent {
  readonly eventType = "VideoGenerationQueuedEvent";
  constructor(
    public readonly videoId: string,
    public readonly workspaceId: string,
    public readonly heygenTaskId: string,
  ) { super(); }
}

export class VideoReadyEvent extends DomainEvent {
  readonly eventType = "VideoReadyEvent";
  constructor(
    public readonly videoId: string,
    public readonly workspaceId: string,
    public readonly storageUrl: string,
  ) { super(); }
}

export class VideoFailedEvent extends DomainEvent {
  readonly eventType = "VideoFailedEvent";
  constructor(
    public readonly videoId: string,
    public readonly reason: string,
  ) { super(); }
}

export class VideoDeletedEvent extends DomainEvent {
  readonly eventType = "VideoDeletedEvent";
  constructor(public readonly videoId: string) { super(); }
}

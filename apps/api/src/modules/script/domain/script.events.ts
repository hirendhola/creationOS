import { DomainEvent } from "@repo/events";

export class ScriptGeneratedEvent extends DomainEvent {
  readonly eventType = "ScriptGeneratedEvent";
  constructor(
    public readonly scriptId: string,
    public readonly workspaceId: string,
    public readonly campaignId: string,
  ) { super(); }
}

export class ScriptUpdatedEvent extends DomainEvent {
  readonly eventType = "ScriptUpdatedEvent";
  constructor(public readonly scriptId: string, public readonly workspaceId: string) { super(); }
}

export class ScriptLockedEvent extends DomainEvent {
  readonly eventType = "ScriptLockedEvent";
  constructor(public readonly scriptId: string, public readonly workspaceId: string) { super(); }
}

export class ScriptArchivedEvent extends DomainEvent {
  readonly eventType = "ScriptArchivedEvent";
  constructor(public readonly scriptId: string, public readonly workspaceId: string) { super(); }
}

export class HooksScoredEvent extends DomainEvent {
  readonly eventType = "HooksScoredEvent";
  constructor(
    public readonly scriptId: string,
    public readonly topHookIndex: number,
  ) { super(); }
}

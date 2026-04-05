import { DomainEvent } from "@repo/events";

export class WorkspaceCreatedEvent extends DomainEvent {
  readonly eventType = "WorkspaceCreatedEvent";
  constructor(
    public readonly workspaceId: string,
    public readonly ownerId: string,
    public readonly plan: string,
  ) { super(); }
}

export class WorkspaceUpdatedEvent extends DomainEvent {
  readonly eventType = "WorkspaceUpdatedEvent";
  constructor(
    public readonly workspaceId: string,
    public readonly changes: Record<string, unknown>,
  ) { super(); }
}

export class WorkspaceDeletedEvent extends DomainEvent {
  readonly eventType = "WorkspaceDeletedEvent";
  constructor(public readonly workspaceId: string) { super(); }
}

export class MemberInvitedEvent extends DomainEvent {
  readonly eventType = "MemberInvitedEvent";
  constructor(
    public readonly workspaceId: string,
    public readonly inviteEmail: string,
    public readonly inviteToken: string,
    public readonly role: string,
  ) { super(); }
}

export class MemberJoinedEvent extends DomainEvent {
  readonly eventType = "MemberJoinedEvent";
  constructor(
    public readonly workspaceId: string,
    public readonly userId: string,
    public readonly role: string,
  ) { super(); }
}

export class MemberRoleChangedEvent extends DomainEvent {
  readonly eventType = "MemberRoleChangedEvent";
  constructor(
    public readonly workspaceId: string,
    public readonly memberId: string,
    public readonly newRole: string,
  ) { super(); }
}

export class MemberRemovedEvent extends DomainEvent {
  readonly eventType = "MemberRemovedEvent";
  constructor(
    public readonly workspaceId: string,
    public readonly memberId: string,
  ) { super(); }
}

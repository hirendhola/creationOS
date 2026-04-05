import { DomainEvent } from "@repo/events";

export class UserRegisteredEvent extends DomainEvent {
  readonly eventType = "UserRegisteredEvent";

  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly workspaceId: string,
  ) {
    super();
  }
}

export class UserLoggedInEvent extends DomainEvent {
  readonly eventType = "UserLoggedInEvent";

  constructor(
    public readonly userId: string,
    public readonly sessionId: string,
  ) {
    super();
  }
}

export class UserLoggedOutEvent extends DomainEvent {
  readonly eventType = "UserLoggedOutEvent";

  constructor(public readonly sessionId: string) {
    super();
  }
}

export class EmailVerifiedEvent extends DomainEvent {
  readonly eventType = "EmailVerifiedEvent";

  constructor(public readonly userId: string) {
    super();
  }
}

export class PasswordResetRequestedEvent extends DomainEvent {
  readonly eventType = "PasswordResetRequestedEvent";

  constructor(
    public readonly userId: string,
    public readonly resetToken: string,
    public readonly email: string,
  ) {
    super();
  }
}

export class PasswordResetCompletedEvent extends DomainEvent {
  readonly eventType = "PasswordResetCompletedEvent";

  constructor(public readonly userId: string) {
    super();
  }
}

export class ApiKeyCreatedEvent extends DomainEvent {
  readonly eventType = "ApiKeyCreatedEvent";

  constructor(
    public readonly apiKeyId: string,
    public readonly workspaceId: string,
    public readonly name: string,
  ) {
    super();
  }
}

export class ApiKeyRevokedEvent extends DomainEvent {
  readonly eventType = "ApiKeyRevokedEvent";

  constructor(
    public readonly apiKeyId: string,
    public readonly workspaceId: string,
  ) {
    super();
  }
}

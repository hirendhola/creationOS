import { DomainError } from "@repo/errors";

export class ActorNotFoundError extends DomainError {
  readonly code = "ACTOR_NOT_FOUND";
  constructor(id: string) { super(`Actor '${id}' not found.`); }
}

export class ActorNotAvailableError extends DomainError {
  readonly code = "ACTOR_NOT_AVAILABLE";
  constructor() { super("This actor is not available for use in this workspace."); }
}

export class ActorSyncFailedError extends DomainError {
  readonly code = "ACTOR_SYNC_FAILED";
  constructor(reason: string) { super(`Actor catalog sync failed: ${reason}`); }
}

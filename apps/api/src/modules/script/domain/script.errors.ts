import { DomainError } from "@repo/errors";

export class ScriptNotFoundError extends DomainError {
  readonly code = "SCRIPT_NOT_FOUND";
  constructor(id: string) { super(`Script '${id}' not found.`); }
}

export class ScriptNotDraftError extends DomainError {
  readonly code = "SCRIPT_NOT_DRAFT";
  constructor() { super("This action is only allowed on draft scripts."); }
}

export class ScriptAlreadyLockedError extends DomainError {
  readonly code = "SCRIPT_ALREADY_LOCKED";
  constructor() { super("This script is locked and cannot be modified."); }
}

export class ScriptAlreadyArchivedError extends DomainError {
  readonly code = "SCRIPT_ALREADY_ARCHIVED";
  constructor() { super("This script has been archived."); }
}

export class ScriptGenerationFailedError extends DomainError {
  readonly code = "SCRIPT_GENERATION_FAILED";
  constructor(reason: string) { super(`Script generation failed: ${reason}`); }
}

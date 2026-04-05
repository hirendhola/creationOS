import { DomainError } from "@repo/errors";

export class VideoNotFoundError extends DomainError {
  readonly code = "VIDEO_NOT_FOUND";
  constructor(id: string) { super(`Video '${id}' not found.`); }
}

export class VideoGenerationFailedError extends DomainError {
  readonly code = "VIDEO_GENERATION_FAILED";
  constructor(reason: string) { super(`Video generation failed: ${reason}`); }
}

export class VideoNotReadyError extends DomainError {
  readonly code = "VIDEO_NOT_READY";
  constructor() { super("The video is not yet ready for this operation."); }
}

export class VideoAlreadyProcessingError extends DomainError {
  readonly code = "VIDEO_ALREADY_PROCESSING";
  constructor() { super("A generation job is already in progress for this video."); }
}

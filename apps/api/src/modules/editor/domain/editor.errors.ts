import { DomainError } from "@repo/errors";

export class CompositionNotFoundError extends DomainError {
  readonly code = "COMPOSITION_NOT_FOUND";
  constructor(id: string) {
    super(`Composition '${id}' not found`);
  }
}

export class ExportJobNotFoundError extends DomainError {
  readonly code = "EXPORT_JOB_NOT_FOUND";
  constructor(id: string) {
    super(`Export job '${id}' not found`);
  }
}

export class CompositionVersionConflictError extends DomainError {
  readonly code = "COMPOSITION_VERSION_CONFLICT";
  constructor(expected: number, actual: number) {
    super(`Version conflict: expected v${expected}, got v${actual}`, { expected, actual });
  }
}

import { DomainError } from "@repo/errors";

export class BatchJobNotFoundError extends DomainError {
  readonly code = "BATCH_JOB_NOT_FOUND";
  constructor(id: string) {
    super(`Batch job '${id}' not found`);
  }
}

export class BatchJobNotCancelableError extends DomainError {
  readonly code = "BATCH_JOB_NOT_CANCELABLE";
  constructor(status: string) {
    super(`Batch job cannot be canceled from status '${status}'`);
  }
}

export class BatchItemLimitExceededError extends DomainError {
  readonly code = "BATCH_ITEM_LIMIT_EXCEEDED";
  constructor(max: number) {
    super(`Batch jobs are limited to ${max} items`);
  }
}

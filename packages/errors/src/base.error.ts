/**
 * Base class for all domain errors in Performance Creative OS.
 *
 * Every domain error carries:
 *  - `code`    — machine-readable string (e.g. "RESOURCE_NOT_FOUND")
 *  - `message` — human-readable description
 *  - `context` — optional additional details for logging/debugging
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  readonly context?: Record<string, unknown>;

  constructor(message: string, context?: Record<string, unknown>) {
    super(message);
    this.name = this.constructor.name;
    this.context = context;
    // Maintain proper stack trace in V8
    if ((Error as any).captureStackTrace) {
      (Error as any).captureStackTrace(this, this.constructor);
    }
  }
}

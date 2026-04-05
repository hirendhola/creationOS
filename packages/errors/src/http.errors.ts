import { DomainError } from "./base.error.js";

// ─── HTTP 404 ─────────────────────────────────────────────────────────────────

/**
 * Thrown when a requested resource cannot be found.
 * Maps to HTTP 404.
 */
export class NotFoundError extends DomainError {
  readonly code = "RESOURCE_NOT_FOUND";

  constructor(resource: string, id?: string, context?: Record<string, unknown>) {
    super(
      id
        ? `${resource} with id '${id}' was not found.`
        : `${resource} was not found.`,
      context
    );
  }
}

// ─── HTTP 401 ─────────────────────────────────────────────────────────────────

/**
 * Thrown when a request lacks valid authentication credentials.
 * Maps to HTTP 401.
 */
export class UnauthorizedError extends DomainError {
  readonly code = "UNAUTHORIZED";

  constructor(message = "Authentication required.", context?: Record<string, unknown>) {
    super(message, context);
  }
}

// ─── HTTP 403 ─────────────────────────────────────────────────────────────────

/**
 * Thrown when an authenticated user lacks permission for the requested action.
 * Maps to HTTP 403.
 */
export class ForbiddenError extends DomainError {
  readonly code = "FORBIDDEN";

  constructor(message = "You do not have permission to perform this action.", context?: Record<string, unknown>) {
    super(message, context);
  }
}

// ─── HTTP 402 ─────────────────────────────────────────────────────────────────

/**
 * Thrown when a workspace has exceeded its video generation quota.
 * Maps to HTTP 402 (Payment Required).
 */
export class QuotaExceededError extends DomainError {
  readonly code = "QUOTA_EXCEEDED";

  constructor(message = "Video generation quota exceeded. Please upgrade your plan or purchase additional credits.", context?: Record<string, unknown>) {
    super(message, context);
  }
}

// ─── HTTP 403 (Plan) ──────────────────────────────────────────────────────────

/**
 * Thrown when an action requires a higher subscription plan.
 * Maps to HTTP 403.
 */
export class PlanRestrictedError extends DomainError {
  readonly code = "PLAN_RESTRICTED";

  constructor(requiredPlan: string, context?: Record<string, unknown>) {
    super(
      `This feature requires the ${requiredPlan} plan or higher.`,
      context
    );
  }
}

// ─── HTTP 422 ─────────────────────────────────────────────────────────────────

/**
 * Thrown when input data fails domain-level validation.
 * Maps to HTTP 422.
 */
export class ValidationError extends DomainError {
  readonly code = "VALIDATION_FAILED";
  readonly fields?: Record<string, string>;

  constructor(message: string, fields?: Record<string, string>, context?: Record<string, unknown>) {
    super(message, context);
    this.fields = fields;
  }
}

// ─── HTTP 409 ─────────────────────────────────────────────────────────────────

/**
 * Thrown when a creation or update conflicts with existing state.
 * Maps to HTTP 409.
 */
export class ConflictError extends DomainError {
  readonly code = "CONFLICT";

  constructor(message: string, context?: Record<string, unknown>) {
    super(message, context);
  }
}

// ─── HTTP 502 ─────────────────────────────────────────────────────────────────

/**
 * Thrown when an upstream external service (HeyGen, Meta, Stripe, etc.) fails.
 * Maps to HTTP 502.
 */
export class ExternalServiceError extends DomainError {
  readonly code = "UPSTREAM_ERROR";
  readonly service: string;

  constructor(service: string, message?: string, context?: Record<string, unknown>) {
    super(
      message ?? `External service '${service}' returned an unexpected error.`,
      context
    );
    this.service = service;
  }
}

// ─── HTTP 500 ─────────────────────────────────────────────────────────────────

/**
 * Thrown for unexpected internal errors that are not the caller's fault.
 * Maps to HTTP 500.
 */
export class InternalError extends DomainError {
  readonly code = "INTERNAL_ERROR";

  constructor(message = "An unexpected internal error occurred.", context?: Record<string, unknown>) {
    super(message, context);
  }
}

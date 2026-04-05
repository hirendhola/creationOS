/**
 * @repo/errors
 *
 * Typed domain error hierarchy for Performance Creative OS.
 * All errors extend DomainError and carry a typed `code` string for HTTP mapping.
 *
 * Error → HTTP status mapping (see spec §6.3):
 *   NotFoundError       → 404 RESOURCE_NOT_FOUND
 *   UnauthorizedError   → 401 UNAUTHORIZED
 *   ForbiddenError      → 403 FORBIDDEN
 *   QuotaExceededError  → 402 QUOTA_EXCEEDED
 *   PlanRestrictedError → 403 PLAN_RESTRICTED
 *   ValidationError     → 422 VALIDATION_FAILED
 *   ConflictError       → 409 CONFLICT
 *   ExternalServiceError→ 502 UPSTREAM_ERROR
 *   InternalError       → 500 INTERNAL_ERROR
 */
export { DomainError } from "./base.error.js";
export {
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  QuotaExceededError,
  PlanRestrictedError,
  ValidationError,
  ConflictError,
  ExternalServiceError,
  InternalError,
} from "./http.errors.js";

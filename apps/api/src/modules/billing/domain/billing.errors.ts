import { DomainError } from "@repo/errors";

export class SubscriptionNotFoundError extends DomainError {
  readonly code = "SUBSCRIPTION_NOT_FOUND";
  constructor(workspaceId: string) {
    super(`No subscription found for workspace '${workspaceId}'`);
  }
}

export class QuotaExceededError extends DomainError {
  readonly code = "QUOTA_EXCEEDED";
  constructor(resource: string, used: number, limit: number) {
    super(`${resource} quota exceeded: ${used}/${limit} used`, { resource, used, limit });
  }
}

export class PlanFeatureNotAvailableError extends DomainError {
  readonly code = "PLAN_FEATURE_NOT_AVAILABLE";
  constructor(feature: string, currentPlan: string) {
    super(`Feature '${feature}' is not available on plan '${currentPlan}'`, { feature, currentPlan });
  }
}

export class StripeWebhookError extends DomainError {
  readonly code = "STRIPE_WEBHOOK_ERROR";
  constructor(message: string) {
    super(message);
  }
}

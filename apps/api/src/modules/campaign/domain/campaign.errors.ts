import { DomainError } from "@repo/errors";

export class CampaignNotFoundError extends DomainError {
  readonly code = "CAMPAIGN_NOT_FOUND";
  constructor(id: string) { super(`Campaign '${id}' not found.`); }
}

export class InvalidCampaignTransitionError extends DomainError {
  readonly code = "INVALID_CAMPAIGN_TRANSITION";
  constructor(from: string, to: string) {
    super(`Cannot transition campaign from '${from}' to '${to}'.`);
  }
}

export class CampaignNotDraftError extends DomainError {
  readonly code = "CAMPAIGN_NOT_DRAFT";
  constructor() { super("This action is only allowed on draft campaigns."); }
}

export class CampaignAlreadyArchivedError extends DomainError {
  readonly code = "CAMPAIGN_ALREADY_ARCHIVED";
  constructor() { super("This campaign has been archived and cannot be modified."); }
}

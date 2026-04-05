import { DomainError } from "@repo/errors";

export class WorkspaceNotFoundError extends DomainError {
  readonly code = "WORKSPACE_NOT_FOUND";
  constructor(id: string) {
    super(`Workspace '${id}' not found.`);
  }
}

export class WorkspaceSlugTakenError extends DomainError {
  readonly code = "WORKSPACE_SLUG_TAKEN";
  constructor(slug: string) {
    super(`The slug '${slug}' is already taken.`);
  }
}

export class NotAMemberError extends DomainError {
  readonly code = "NOT_A_MEMBER";
  constructor() {
    super("You are not a member of this workspace.");
  }
}

export class InsufficientRoleError extends DomainError {
  readonly code = "INSUFFICIENT_ROLE";
  constructor(required: string) {
    super(`This action requires the '${required}' role or higher.`);
  }
}

export class MemberAlreadyExistsError extends DomainError {
  readonly code = "MEMBER_ALREADY_EXISTS";
  constructor(email: string) {
    super(`'${email}' is already a member of this workspace.`);
  }
}

export class InviteTokenExpiredError extends DomainError {
  readonly code = "INVITE_TOKEN_EXPIRED";
  constructor() {
    super("This invite link has expired or is invalid.");
  }
}

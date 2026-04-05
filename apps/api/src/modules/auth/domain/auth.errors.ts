import { DomainError } from "@repo/errors";

// ─── Auth-specific domain errors ─────────────────────────────────────────────

export class InvalidCredentialsError extends DomainError {
  readonly code = "INVALID_CREDENTIALS";
  constructor() {
    super("The email or password you entered is incorrect.");
  }
}

export class EmailAlreadyExistsError extends DomainError {
  readonly code = "EMAIL_ALREADY_EXISTS";
  constructor(email: string) {
    super(`An account with email '${email}' already exists.`);
  }
}

export class EmailNotVerifiedError extends DomainError {
  readonly code = "EMAIL_NOT_VERIFIED";
  constructor() {
    super("Please verify your email address before signing in.");
  }
}

export class InvalidTokenError extends DomainError {
  readonly code = "INVALID_TOKEN";
  constructor(message = "The token is invalid or has expired.") {
    super(message);
  }
}

export class SessionExpiredError extends DomainError {
  readonly code = "SESSION_EXPIRED";
  constructor() {
    super("Your session has expired. Please sign in again.");
  }
}

export class ApiKeyLimitReachedError extends DomainError {
  readonly code = "API_KEY_LIMIT_REACHED";
  constructor(limit: number) {
    super(`You have reached the maximum of ${limit} API keys. Revoke an existing key to create a new one.`);
  }
}

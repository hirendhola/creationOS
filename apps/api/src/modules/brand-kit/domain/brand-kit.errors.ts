import { DomainError } from "@repo/errors";

export class BrandKitNotFoundError extends DomainError {
  readonly code = "BRAND_KIT_NOT_FOUND";
  constructor(workspaceId: string) {
    super(`Brand kit for workspace '${workspaceId}' not found`);
  }
}

export class BrandKitAlreadyExistsError extends DomainError {
  readonly code = "BRAND_KIT_ALREADY_EXISTS";
  constructor(workspaceId: string) {
    super(`Brand kit already exists for workspace '${workspaceId}'`);
  }
}

import type { Context } from "hono";
import type { WorkspacePlan, WorkspaceMemberRole, ApiKeyScope } from "@repo/types";

/**
 * Authenticated user data extracted from JWT or API key, stored in Hono context.
 * Populated by auth.middleware.ts — never trust workspaceId from request body.
 */
export interface AuthUser {
  userId: string;
  workspaceId: string;
  email: string;
  plan: WorkspacePlan;
  role: WorkspaceMemberRole;
  /** Set when authenticated via API key (not JWT) */
  apiKeyScopes?: ApiKeyScope[];
  /** Whether this request was authenticated via API key (vs JWT) */
  isApiKey: boolean;
}

/**
 * Workspace snapshot loaded by workspace.middleware.ts from cache or DB.
 * Avoids repeated DB calls within a single request.
 */
export interface WorkspaceContext {
  id: string;
  name: string;
  slug: string;
  plan: WorkspacePlan;
  onboardingStep: number;
  hasActiveSubscription: boolean;
  videoCreditsRemaining: number;
}

/**
 * Variables for the Hono context — typed extensions.
 * Access via: c.get('user'), c.get('workspace'), c.get('requestId')
 */
export type AppContextVariables = {
  user: AuthUser;
  workspace: WorkspaceContext;
  requestId: string;
};

/** Typed Hono context used throughout the application.  */
export type AppContext = Context<{ Variables: AppContextVariables }>;

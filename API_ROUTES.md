# Backend API Routes Documentation

This document serves as the foundation for our frontend integration. It outlines every single route exposed by the backend, categorized by feature module, so we know exactly what API calls need to be wired into the frontend data layer (React Query / SWR / fetch).

All routes are prefixed with `/api/v1/` (or whatever the main router prefix is) and generally require an `Authorization: Bearer <token>` header, except for public webhook/callback endpoints.

## Auth (`/auth`)
*   `POST /register` - Register a new user and create an initial workspace.
*   `POST /login` - Authenticate user, returns session tokens.
*   `POST /refresh` - Refresh an expired access token using the refresh token.
*   `POST /logout` - Invalidate current session.
*   `GET /verify-email` - Validate email via verification token.
*   `POST /forgot-password` - Request a password reset link.
*   `POST /reset-password` - Submit new password with reset token.
*   `GET /me` - Get current authenticated user profile.
*   `GET /api-keys` - List all API keys for the current user/workspace.
*   `POST /api-keys` - Generate a new API key.
*   `DELETE /api-keys/:id` - Revoke an API key.

## Workspace & Meta Integration (`/workspaces`)
*   `GET /` - List all workspaces the user has access to.
*   `POST /` - Create a new workspace.
*   `GET /:id` - Get specific workspace settings/details.
*   `PATCH /:id` - Update workspace details (name, settings).
*   `DELETE /:id` - Delete a workspace.
*   `GET /:id/members` - List users in a workspace.
*   `POST /:id/members` - Invite a new member to the workspace.
*   `POST /accept-invite` - Accept a workspace invitation.
*   `PATCH /:id/members/:memberId` - Update member role (e.g. EDITOR to ADMIN).
*   `DELETE /:id/members/:memberId` - Remove member from workspace.
*   `GET /:id/meta/connect` - **Meta Ads** flow: Generates Meta OAuth redirect URL.
*   `GET /meta/callback` - **Meta Ads** webhook callback for accepting auth tokens (Public-ish redirect).

## Actor & Catalog (`/actors`)
*   `GET /` - List available actors (standard + custom).
*   `POST /` - Create a new custom actor / Voice clone.
*   `POST /sync` - Sync actor catalog with external providers (e.g. HeyGen).
*   `GET /:id` - Get specific actor details.
*   `DELETE /:id` - Delete a custom actor.

## Brand Kit (`/brand-kit`)
*   `GET /` - Fetch workspace brand guidelines (colors, fonts, logos).
*   `PUT /` - Upsert (Create or Update) the brand kit for the workspace.

## Campaign (`/campaigns`)
*   `GET /` - List marketing campaigns for the workspace.
*   `POST /` - Create a new campaign.
*   `GET /:id` - Get campaign details.
*   `PATCH /:id` - Update campaign (goal, target audience, description).
*   `DELETE /:id` - Delete campaign.
*   `POST /:id/launch` - Launch a campaign to Ad Providers (e.g. Meta Ads).
*   `POST /:id/pause` - Pause an active ad campaign.
*   `POST /:id/archive` - Archive an old campaign.

## Script Generation (`/scripts`)
*   `GET /` - List scripts.
*   `POST /generate` - **AI Tool**: Generate a new script using LLM base on brief/angle.
*   `GET /:id` - Get script contents.
*   `PATCH /:id` - Manually edit script text/options.
*   `POST /:id/lock` - Lock a script when approved.
*   `POST /:id/archive` - Archive a script.
*   `POST /:id/score-hooks` - **AI Tool**: Evaluate the potential performance score of hooks.

## Video (`/videos`)
*   `GET /` - List single videos.
*   `POST /` - Create a video record from a script/actor combo.
*   `GET /:id` - Get video details and render status.
*   `DELETE /:id` - Delete a video setup.
*   `POST /:id/generate` - **AI Tool**: Triggers AI generation for the avatar/video. Consumes VideoCredits.
*   `PATCH /:id/status` - Webhook/internal callback to update video rendering status.

## Batch Processing (`/batch`)
*   `GET /` - List historical batch generation jobs.
*   `POST /` - Create a batch job (multiple scripts/actors combined into dozens of videos). *Gated heavily by limits & tier*.
*   `GET /:id` - View progress/status of a batch job.
*   `POST /:id/cancel` - Cancel an active batch process.

## Composition & Editor (`/editor`)
*   `GET /compositions/:videoId` - Load the Remotion composition state for the web editor.
*   `PATCH /compositions/:videoId` - Save timeline edits from the web editor.
*   `POST /compositions/:videoId/export` - Trigger a Remotion rendering export job.
*   `GET /export-jobs` - List completed renders/exports.
*   `GET /export-jobs/:id` - Check status of a rendering composition.

## Analytics & Tracking (`/analytics`)
*   `GET /performance` - Meta Ads ROAS, CTR, Spend charts data.
*   `GET /insights` - Custom AI-generated insights for videos.
*   `POST /insights/generate` - Trigger AI to evaluate winning/losing ad variants.
*   `PATCH /insights/:id/read` - Mark insight as read.

## Notifications (`/notifications`)
*   `GET /` - List user notifications (e.g. Batch completed, Render failed).
*   `POST /mark-all-read` - Mark all as read.
*   `GET /preferences` - View email/app notification toggles.
*   `PUT /preferences` - Update notification settings.

## Billing & Quota (`/billing`)
*   `GET /subscription` - Current plan (FREE, PRO, AGENCY).
*   `GET /credits` - Video/Render credit ledger.
*   `GET /quota` - Available vs Used quotas (rate limits).
*   `GET /invoices` - Past Stripe billing history.
*   `POST /stripe-webhook` - External webhook from Stripe to process plan upgrades.

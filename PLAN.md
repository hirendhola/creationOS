**PERFORMANCE CREATIVE OS**

Backend System Design Specification

*Enterprise Architecture · Dependency Injection ·
Domain-Driven Design*

| **Stack** Hono · Bun · PostgreSQL | **Pattern** DI · Repository · CQRS | **Version** 1.0 — April 2026 |
| ----------------------------------------- | ------------------------------------------ | ----------------------------------- |

# 1. Architecture Philosophy & Core

Principles

This document defines the
complete backend system design for the Performance Creative OS — a platform
that ingests product briefs, generates AI-powered UGC-style video ads, provides
an in-browser editor, runs batch generation jobs, and closes the loop with real
ad performance data pulled from Meta and TikTok.

Every decision in this architecture is made with three
constraints in mind: horizontal scalability from day one, complete testability
at every layer, and zero coupling between domains. You should be able to swap
the video generation provider (HeyGen → D-ID), replace the job queue (BullMQ →
SQS), or add a new AI provider without touching anything outside the relevant
adapter.

## 1.1 Guiding Principles

| **Dependency Inversion over Direct Coupling** |
| --------------------------------------------------- |

No service ever instantiates its own dependencies. Every
dependency is injected at the composition root. This makes unit testing trivial
— swap any real dependency for a mock at the container level.

| **Ports & Adapters (Hexagonal Architecture)** |
| --------------------------------------------------- |

The domain core knows nothing about HTTP, databases, queues,
or external APIs. It defines interfaces (ports). Adapters (Hono handlers,
Prisma repositories, HeyGen clients) implement those interfaces. The domain is
infrastructure-agnostic.

| **Repository Pattern for all persistence** |
| ------------------------------------------------ |

No raw database calls in services. Every data access goes
through a repository interface. Repositories are injected. Tests use in-memory
repository implementations. Production uses Prisma adapters.

| **CQRS — Commands separate from Queries** |
| ------------------------------------------------ |

Write operations (commands) and read operations (queries) are
handled by separate use-case classes. Commands mutate state and emit domain
events. Queries are read-only and can be optimized independently. This lets you
scale reads and writes separately.

| **Domain Events for cross-domain communication** |
| ------------------------------------------------------ |

Domains do not call each other directly. When VideoGeneration
completes, it emits a VideoGeneratedEvent. The Analytics domain subscribes and
ingests it. The Notification domain subscribes and fires a webhook. No direct
coupling.

## 1.2 What This Is Not

•
Not a microservices architecture at launch — this is a
monolith-first, module-per-domain design that can be extracted into
microservices later with minimal refactoring

•
Not an anemic domain model — domain entities carry
business rules, not just data fields

•
Not REST-only — GraphQL for the frontend dashboard,
REST for public API and webhooks, tRPC for type-safe internal communication
where applicable

# 2. Monorepo Structure & Module

Boundaries

The codebase lives in a
Turborepo monorepo. The backend is a single Bun/Hono application structured as
domain modules. Each domain module is a self-contained package with its own
types, use cases, repositories, and event definitions.

## 2.1 Top-Level Monorepo Layout

|  apps/  web/ → Next.js frontend  api/ → Hono/Bun backend (this
  document)  worker/ → Background job processor
  (same Bun runtime)   packages/  @repo/types → Shared TypeScript types &
  Zod schemas  @repo/events → Domain event definitions

| (typed)  @repo/errors → Typed error classes hierarchy  @repo/logger → Structured logger (Pino)  @repo/config → Env schema validation (Zod)  @repo/test-utils → Shared mock factories, test helpers   turbo.json package.json bun.lockb |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |

## 2.2 API Application Structure (apps/api/)

|  src/  main.ts → Entry point: compose
  container, start server  container.ts → DI composition root  server.ts → Hono app factory (receives
  injected deps)    ── domain modules
  ──────────────────────────────────────────────────    modules/  auth/  workspace/  campaign/  script/  actor/  video/  batch/  editor/  analytics/  brand-kit/  billing/  team/  notification/  integration/  ad-library/    ── infrastructure
  ──────────────────────────────────────────────────    infrastructure/  database/  prisma.client.ts → Singleton Prisma client (injected)  migrations/  queue/  bullmq.client.ts → BullMQ connection  queues.ts → Queue definitions (typed)  storage/  r2.client.ts → Cloudflare R2 adapter  cache/  redis.client.ts → Redis/Upstash client  ai/  claude.client.ts → Anthropic SDK wrapper  heygen.client.ts → HeyGen API adapter  did.client.ts → D-ID API adapter (swap target)  whisper.client.ts → Whisper transcription adapter  meta/  meta-ads.client.ts → Meta Marketing API adapter  email/  resend.client.ts → Resend email adapter  event-bus/  event-bus.ts → In-process typed event emitter    ── shared
  ──────────────────────────────────────────────────────────    shared/  middleware/  auth.middleware.ts  rate-limit.middleware.ts  workspace.middleware.ts  error-handler.middleware.ts  guards/  plan.guard.ts  quota.guard.ts  pipes/  zod-validator.ts  types/  context.ts → Hono context type with auth user

+ | workspace |
  | --------- |

## 2.3 Module Internal Structure (applies to every module)

Every domain module follows the
exact same internal layout. This is non-negotiable — consistency is the
discipline.

|  modules/video/    domain/  video.entity.ts → Video entity with business rules  video.value-objects.ts→ VideoStatus,
  VideoFormat, etc.  video.errors.ts → VideoNotFoundError,
  VideoQuotaExceededError, etc.  video.events.ts → VideoGeneratedEvent,
  VideoFailedEvent, etc.  video.repository.ts → IVideoRepository interface (port)    application/  commands/  create-video/ → One folder per command  create-video.command.ts → Input DTO (Zod schema)  create-video.handler.ts → Command handler (use case)  create-video.handler.spec.ts → Unit
  tests  retry-video/  delete-video/  queries/  get-video/  get-video.query.ts  get-video.handler.ts  get-video.handler.spec.ts  list-campaign-videos/  ports/  video-generator.port.ts →
  IVideoGenerator interface  video-storage.port.ts → IVideoStorage interface    infrastructure/  prisma-video.repository.ts → Prisma implementation of
  IVideoRepository  heygen-video-generator.ts → HeyGen implementation of
  IVideoGenerator  r2-video-storage.ts → R2 implementation of
  IVideoStorage    presentation/  video.router.ts → Hono router, wires HTTP →
  handlers  video.dto.ts → Request/response shapes  video.mapper.ts → Entity → DTO mapping    index.ts → Module barrel

| (exports only what other modules need) |
| -------------------------------------- |

# 3. Dependency Injection — Container Design

DI is implemented with Tsyringe
(Microsoft) — lightweight, TypeScript-native, decorator-based, works cleanly
with Bun. The composition root (container.ts) is the only place in the codebase
where concrete implementations are bound to interfaces. Everything else depends
on abstractions.

## 3.1 DI Container Layers

| **Layer**                                                 | **What registers here** | **Scope** |
| --------------------------------------------------------------- | ----------------------------- | --------------- |
| Infrastructure                                                  | PrismaClient,                 |                 |
| RedisClient, R2Client, BullMQClient, ClaudeClient, HeyGenClient | Singleton                     |                 |
| Repositories                                                    | PrismaVideoRepository         |                 |
| → IVideoRepository, etc.                                       | Singleton                     |                 |
| External                                                        |                               |                 |
| Ports                                                           | HeyGenVideoGenerator          |                 |
| → IVideoGenerator, ResendEmailAdapter → IEmailPort            | Singleton                     |                 |
| Event                                                           |                               |                 |
| Bus                                                             | InProcessEventBus             |                 |
| → IEventBus                                                    | Singleton                     |                 |
| Command                                                         |                               |                 |
| Handlers                                                        | CreateVideoHandler,           |                 |
| StartBatchHandler, etc.                                         | Transient                     |                 |
| Query                                                           |                               |                 |
| Handlers                                                        | GetVideoHandler,              |                 |
| ListCampaignVideosHandler, etc.                                 | Transient                     |                 |
| Routers                                                         | VideoRouter,                  |                 |
| CampaignRouter, etc. (receive injected handlers)                | Singleton                     |                 |

## 3.2 Injection Token Convention

Every interface has a matching
injection token defined in a tokens.ts file. Tokens prevent string-based
injection magic — they are typed Symbol constants.

|  // shared/tokens.ts export const TOKENS = {  // Infrastructure  PrismaClient: Symbol('PrismaClient'),  RedisClient: Symbol('RedisClient'),  R2Client: Symbol('R2Client'),  EventBus: Symbol('IEventBus'),    // Ports — Video  VideoRepository: Symbol('IVideoRepository'),  VideoGenerator: Symbol('IVideoGenerator'),  VideoStorage: Symbol('IVideoStorage'),    // Ports — Script  ScriptRepository: Symbol('IScriptRepository'),  ScriptGenerator: Symbol('IScriptGenerator'),    // Ports — Analytics  AnalyticsRepository:

| Symbol('IAnalyticsRepository'),  MetaAdsClient: Symbol('IMetaAdsClient'),  // ... one token per interface } as const; |
| --------------------------------------------------------------------------------------------------------------------- |

## 3.3 Swappable Adapters — The Provider Pattern

Every external service (video
gen, email, storage) has an interface and at minimum two implementations: a
real production adapter and a stub/fake for testing. The container.ts selects
which to bind based on environment.

|  // container.ts
  (composition root) container.registerSingleton`<IVideoGenerator>`(  TOKENS.VideoGenerator,  process.env.VIDEO_PROVIDER === 'heygen'  ? HeyGenVideoGenerator  : DIVideoGenerator // fallback / test stub );   // Test environment:
  swap everything to fakes if (process.env.NODE_ENV
  === 'test') {  container.register(TOKENS.VideoRepository,

| { useClass: InMemoryVideoRepository });  container.register(TOKENS.VideoGenerator, { useClass: FakeVideoGenerator });  container.register(TOKENS.EmailPort, { useClass: FakeEmailAdapter }); } |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

# 4. Domain Modules — Full Specification

This section defines every
module, its responsibilities, its command and query handlers, its domain
events, and its external dependencies. This is the ground truth for what gets
built.

## 4.1 Auth Module

|  **Responsibility: session management, JWT issuance, OAuth

| flows, API key management** |
| --------------------------- |

### Entities & Value Objects

•
User entity: id, email, name, avatarUrl,
emailVerifiedAt, createdAt

•
Session value object: sessionToken, userId, expiresAt,
userAgent, ipAddress

•
ApiKey value object: keyHash (never store raw), prefix
(last 4 for display), scopes[], expiresAt

### Commands

| **Command**                                                      | **Input** | **Side Effects** |
| ---------------------------------------------------------------------- | --------------- | ---------------------- |
| RegisterWithEmail                                                      | email,          |                        |
| password, name                                                         | Creates         |                        |
| User, hashes password (Argon2id), sends verification email event       |                 |                        |
| LoginWithEmail                                                         | email,          |                        |
| password                                                               | Validates       |                        |
| credentials, issues JWT (15m) + refresh token (30d) in httpOnly cookie |                 |                        |
| LoginWithGoogle                                                        | code,           |                        |
| codeVerifier                                                           | OAuth2          |                        |
| PKCE flow, upserts User, issues tokens                                 |                 |                        |
| LoginWithMeta                                                          | code            | Meta                   |
| OAuth, stores Meta access token for ad account access later            |                 |                        |
| RefreshToken                                                           | refreshToken    |                        |
| (cookie)                                                               | Rotates         |                        |
| refresh token, issues new JWT                                          |                 |                        |
| Logout                                                                 | sessionToken    | Invalidates            |
| refresh token in Redis blocklist                                       |                 |                        |
| VerifyEmail                                                            | token           | Marks                  |
| emailVerifiedAt, deletes token                                         |                 |                        |
| RequestPasswordReset                                                   | email           | Emits                  |
| PasswordResetRequestedEvent, sends email with TOTP-style token         |                 |                        |
| ResetPassword                                                          | token,          |                        |
| newPassword                                                            | Validates       |                        |
| token, hashes password, invalidates all sessions                       |                 |                        |
| CreateApiKey                                                           | name,           |                        |
| scopes[], expiresAt                                                    | Creates         |                        |
| ApiKey, returns raw key ONCE, stores hash                              |                 |                        |
| RevokeApiKey                                                           | keyId           | Soft-deletes           |
| ApiKey                                                                 |                 |                        |

### Queries

•
GetCurrentUser — returns authenticated user profile
from JWT sub claim

•
ListApiKeys — returns all API keys for workspace
(prefix + metadata only, never hash)

### Domain Events

•
UserRegisteredEvent { userId, email, name }

•
UserVerifiedEmailEvent { userId }

•
PasswordResetRequestedEvent { userId, resetToken,
expiresAt }

### Infrastructure Dependencies

•
IUserRepository — PrismaUserRepository

•
ISessionStore — RedisSessionStore (refresh token
storage + blocklist)

•
IEmailPort — ResendEmailAdapter (consumed via event
subscription, not direct call)

•
JWT signing: @elysiajs/jwt or jose library, RS256 keys
(not HS256)

•
Password hashing: Argon2id via @node-rs/argon2
(Bun-native bindings)

Auth tokens: Access JWT (15 min, RS256, payload: sub,
workspaceId, plan, email). Refresh token (30 day, opaque, stored in Redis with
userId mapping). API keys (bearer token, validated via hash lookup, scoped to
read/write/admin).

## 4.2 Workspace Module

|  **Responsibility: workspace CRUD, onboarding state

| machine, user-workspace membership** |
| ------------------------------------ |

### Entities

•
Workspace entity: id, name, slug, logoUrl, plan (enum),
ownerId, settings (JSONB), onboardingStep (0-4), createdAt

•
WorkspaceMember entity: workspaceId, userId, role
(OWNER | ADMIN | EDITOR | VIEWER), invitedAt, joinedAt

### Commands

| **Command**                                                              | **Key Logic** |
| ------------------------------------------------------------------------------ | ------------------- |
| CreateWorkspace                                                                | Called              |
| on first login. Generates slug. Sets owner as OWNER member. Emits              |                     |
| WorkspaceCreatedEvent.                                                         |                     |
| UpdateWorkspaceSettings                                                        | Updates             |
| name, logo, timezone. Validates slug uniqueness.                               |                     |
| CompleteOnboardingStep                                                         | Advances            |
| onboardingStep state machine (0→1→2→3→4). Validates each step has required |                     |
| data before advancing.                                                         |                     |
| InviteMember                                                                   | Creates             |
| pending WorkspaceMember with VIEWER default. Sends invite email. Token         |                     |
| expires in 7 days.                                                             |                     |
| AcceptInvite                                                                   | Activates           |
| WorkspaceMember, associates with User account.                                 |                     |
| UpdateMemberRole                                                               | OWNER               |
| only. Cannot demote last OWNER.                                                |                     |
| RemoveMember                                                                   | OWNER/ADMIN.        |
| Cannot remove OWNER. Cascades revoke of their API keys scoped to this          |                     |
| workspace.                                                                     |                     |
| TransferOwnership                                                              | Atomically          |
| swaps OWNER role. Requires password confirmation.                              |                     |

### Domain Events

•
WorkspaceCreatedEvent { workspaceId, ownerId, plan }

•
MemberInvitedEvent { workspaceId, inviteeEmail, role,
inviteToken }

•
MemberJoinedEvent { workspaceId, userId, role }

•
OnboardingCompletedEvent { workspaceId } — triggers
Notification to send welcome sequence

## 4.3 Campaign Module

|  **Responsibility: campaign lifecycle, video grouping,

| status management, Meta account linking** |
| ----------------------------------------- |

### Entities

•
Campaign entity: id, workspaceId, name, status
(DRAFT|ACTIVE|PAUSED|ARCHIVED), goal (enum), platforms (enum[]),
targetAudience, productDescription, metaAdAccountId (nullable), createdBy,
createdAt, updatedAt

### Commands & Queries

| **Handler**                                                           | **Type** | **Notes** |
| --------------------------------------------------------------------------- | -------------- | --------------- |
| CreateCampaign                                                              | Command        | Validates       |
| workspace quota (plan limits). Emits CampaignCreatedEvent.                  |                |                 |
| UpdateCampaign                                                              | Command        | Patches         |
| name, audience, product info. Status changes go through dedicated commands. |                |                 |
| ActivateCampaign                                                            | Command        | DRAFT           |
| → ACTIVE. Validates at least 1 video exists.                               |                |                 |
| PauseCampaign                                                               | Command        | ACTIVE          |
| → PAUSED.                                                                  |                |                 |
| ArchiveCampaign                                                             | Command        | Any             |
| → ARCHIVED. Soft delete — data retained for analytics.                    |                |                 |
| LinkMetaAdAccount                                                           | Command        | Associates      |
| Meta ad account ID. Validates via Meta API that workspace has access.       |                |                 |
| GetCampaign                                                                 | Query          | Returns         |
| campaign + video count + latest performance snapshot.                       |                |                 |
| ListCampaigns                                                               | Query          | Paginated.      |
| Filters: status, platform, dateRange. Sort: name, createdAt, avgCTR.        |                |                 |
| GetCampaignPerformanceSummary                                               | Query          | Aggregates      |
| CTR, impressions, spend across all videos in campaign.                      |                |                 |

### Business Rules (enforced in entity, not handler)

•
A DRAFT campaign cannot be activated without at least
one non-FAILED video

•
An ARCHIVED campaign is read-only — no videos can be
added

•
Campaign count per workspace is enforced by plan quota
(Billing module enforces via QuotaGuard middleware)

## 4.4 Script Module

|  **Responsibility: AI script generation, variant

| management, hook scoring, template library** |
| -------------------------------------------- |

### Entities & Value Objects

•
Script entity: id, campaignId, workspaceId, hookText,
bodyText, ctaText, angle (enum: PAIN_POINT | SOCIAL_PROOF | CURIOSITY |
DIRECT_OFFER | COMPARISON), tone (enum), estimatedDuration (seconds), status
(DRAFT|LOCKED|ARCHIVED), createdAt

•
ScriptGeneration value object: productDescription,
targetAudience, goal, platform, count (default 6), toneHints[]

•
HookScore value object: estimatedHookRate (float),
confidence (HIGH|MEDIUM|LOW), scoringModel (string)

### Commands

| **Command**                                                            | **Notes** |
| ---------------------------------------------------------------------------- | --------------- |
| GenerateScripts                                                              | Calls           |
| Claude API via IScriptGenerator port. Returns 6 Script entities. Each scored |                 |
| by HookScorer. Stored in DB. Emits ScriptsGeneratedEvent.                    |                 |
| RegenerateScript                                                             | Re-generates    |
| a single script with optional tone/angle override. Creates new Script        |                 |
| version, does not mutate original.                                           |                 |
| LockScript                                                                   | Transitions     |
| Script DRAFT → LOCKED. A locked script can be used in video generation.     |                 |
| Prevents further mutation.                                                   |                 |
| UnlockScript                                                                 | LOCKED          |
| → DRAFT. Only allowed if not already used in a completed video.             |                 |
| ArchiveScript                                                                | Soft-deletes.   |
| Cannot archive if linked to PENDING/PROCESSING video.                        |                 |
| UpdateScriptManually                                                         | Direct          |
| edit of hook/body/CTA. Only on DRAFT scripts. Clears HookScore (requires     |                 |
| re-scoring).                                                                 |                 |
| ScoreScript                                                                  | Re-runs         |
| hook scoring on a script. Calls IHookScorer port (Claude with scoring        |                 |
| prompt).                                                                     |                 |
| ImportScriptsFromCSV                                                         | Parses          |
| CSV (hook, body, CTA, angle columns). Validates, creates Script entities in  |                 |
| bulk. Used by Batch module.                                                  |                 |

### IScriptGenerator Port Contract

|  interface
  IScriptGenerator {  generate(params: ScriptGenParams):
  Promise<ScriptDraft[]>; }   interface

| ScriptGenParams {  productDescription: string;  targetAudience: string;  goal: CampaignGoal;  platform: AdPlatform;  count: number;  toneHints?: ToneHint[];  existingHooks?: string[]; // avoid repetition in regeneration }   interface ScriptDraft {  hookText: string;  bodyText: string;  ctaText: string;  angle: ScriptAngle;  estimatedDuration: number; } |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |

### Claude Prompt Architecture for Script Generation

The script generation prompt is
NOT a hardcoded string in the handler. It lives in a PromptBuilder class
(injected), reads from a prompt template store (DB table: prompt_templates),
and is versioned. This allows A/B testing prompt variants and rolling back bad
prompts without a deploy.

•
PromptTemplate entity: id, name (e.g.
"script-gen-v3"), body (template string with {{variables}}), version,
isActive

•
PromptBuilder.build(templateName, variables) → string

•
Templates are cached in Redis (5 min TTL)

•
Prompt template mutations require ADMIN role and emit
PromptTemplateChangedEvent for audit log

## 4.5 Actor Module

|  **Responsibility: actor catalog management, filtering,

| preview generation, custom actor uploads** |
| ------------------------------------------ |

### Entities

•
Actor entity: id, name, providerId (HeyGen internal
ID), providerType (enum: HEYGEN | DID | CUSTOM), gender (enum), ageGroup
(enum), vibes (enum[]), setting (enum), previewVideoUrl, thumbnailUrl,
isActive, isCustom, workspaceId (null = platform actor, not null =
workspace-private custom actor)

### Commands & Queries

| **Handler**                                                             | **Type** | **Notes** |
| ----------------------------------------------------------------------------- | -------------- | --------------- |
| SyncActorCatalog                                                              | Command        | Admin-only.     |
| Calls HeyGen API, upserts Actor records. Run on schedule (daily cron).        |                |                 |
| Idempotent.                                                                   |                |                 |
| CreateCustomActor                                                             | Command        | Workspace       |
| uploads video footage. Calls HeyGen custom avatar creation API. Polls status. |                |                 |
| Only on Pro+ plan (QuotaGuard).                                               |                |                 |
| DeactivateActor                                                               | Command        | Platform        |
| admin only. Soft-disables actor across all workspaces.                        |                |                 |
| GetActor                                                                      | Query          | Single          |
| actor by ID.                                                                  |                |                 |
| ListActors                                                                    | Query          | Filterable      |
| by gender, ageGroup, vibes[], setting. Paginated. Workspace context           |                |                 |
| determines which custom actors are visible.                                   |                |                 |
| GetActorPreview                                                               | Query          | Returns         |
| pre-signed R2 URL for preview video. 1-hour expiry.                           |                |                 |
| SearchActors                                                                  | Query          | Full-text       |
| search on actor name and tags. Uses PostgreSQL tsvector.                      |                |                 |

## 4.6 Video Module

|  **Responsibility: video generation lifecycle, job

| dispatch, status polling, delivery** |
| ------------------------------------ |

This is the most critical
module. Video generation is async by nature — a request to generate a video
kicks off a background job, which polls HeyGen until complete, then stores the
result in R2. The HTTP layer never waits for video generation.

### Video Entity State Machine

|  DRAFT → QUEUED →
  PROCESSING → READY  ↘ FAILED   DRAFT: Script locked, actor selected, not yet
  submitted to queue QUEUED: Job submitted to BullMQ. HeyGen request
  not yet fired. PROCESSING: HeyGen job
  ID acquired, polling in progress. READY: Video downloaded from HeyGen, stored in
  R2, URL available. FAILED: Terminal failure. Retry count exhausted

| or non-retryable error. |
| ----------------------- |

### Video Entity Fields

•
id, campaignId, workspaceId, scriptId, actorId, status
(VideoStatus enum)

•
aspectRatio (enum: NINE_SIXTEEN | ONE_ONE |
SIXTEEN_NINE)

•
backgroundId (nullable — system background or custom)

•
voiceSettings (JSONB: speed, pitch, voiceId)

•
providerJobId (HeyGen job ID — nullable until
PROCESSING)

•
rawVideoUrl (HeyGen CDN URL — temp), storedVideoUrl (R2
permanent URL)

•
duration (seconds, populated on READY)

•
failureReason (nullable), retryCount, maxRetries (3)

•
generatedAt, createdAt, updatedAt

### Commands

| **Command**                                                              | **Notes** |
| ------------------------------------------------------------------------------ | --------------- |
| CreateVideo                                                                    | Validates       |
| script is LOCKED, actor exists and is active. Checks workspace quota. Creates  |                 |
| Video in DRAFT. Emits VideoCreatedEvent.                                       |                 |
| QueueVideoGeneration                                                           | DRAFT           |
| → QUEUED. Adds job to BullMQ video-generation queue. Job payload: videoId     |                 |
| only.                                                                          |                 |
| RetryVideo                                                                     | FAILED          |
| → QUEUED. Only if retryCount < maxRetries. Resets providerJobId.              |                 |
| DeleteVideo                                                                    | Hard            |
| delete only if DRAFT or FAILED. READY videos are soft-deleted (archived) — R2 |                 |
| object retained for 90 days per retention policy.                              |                 |
| UpdateVideoSettings                                                            | Only            |
| on DRAFT. Patches aspect ratio, voice settings, background.                    |                 |

### Background Job: VideoGenerationProcessor (apps/worker/)

|  VideoGenerationProcessor.process(job:
  Job<{ videoId: string }>):    1. Load Video entity from repository  2. Load Script, Actor entities  3. Call IVideoGenerator.submit(script,
  actor, settings)  → Returns providerJobId  4. Update Video: status=PROCESSING,
  providerJobId saved  5. Poll
  IVideoGenerator.getStatus(providerJobId) every 5s  → Timeout after 10 minutes (terminal
  FAILED)  6. On success: download video from CDN URL  7. Upload to R2 via
  IVideoStorage.store(videoId, buffer)  8. Update Video: status=READY,
  storedVideoUrl, duration  9. Emit VideoGeneratedEvent { videoId,
  workspaceId, duration }  10. On any error: increment retryCount, set
  FAILED if maxRetries hit  Emit VideoFailedEvent { videoId, reason,

| retryCount } |
| ------------ |

### IVideoGenerator Port Contract

|  interface
  IVideoGenerator {  submit(params: VideoGenerationParams):
  Promise<{ providerJobId: string }>;  getStatus(providerJobId: string):
  Promise`<VideoProviderStatus>`;  cancel(providerJobId: string):
  Promise`<void>`; }   interface
  VideoGenerationParams {  script: { hookText: string; bodyText:
  string; ctaText: string };  actor: { providerId: string; providerType:
  string };  voice: { speed: number; pitch: number;
  voiceId: string };  background: { type: BackgroundType; value:
  string };  aspectRatio: AspectRatio; }   interface
  VideoProviderStatus {  state: "pending" |
  "processing" | "done" | "error";  videoUrl?: string;  errorMessage?: string; }  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |

## 4.7 Batch Module

|  **Responsibility: bulk video generation, CSV ingestion,

| job orchestration, result aggregation** |
| --------------------------------------- |

### Entities

•
BatchJob entity: id, workspaceId, campaignId, name,
totalCount, queuedCount, processingCount, readyCount, failedCount, status
(PENDING|RUNNING|PARTIAL|COMPLETED|FAILED), createdBy, createdAt, completedAt

•
BatchItem entity: id, batchJobId, videoId (nullable
until created), scriptData (JSONB snapshot), actorId, status, failureReason

### Commands

| **Command**                                                             | **Notes** |
| ----------------------------------------------------------------------------- | --------------- |
| CreateBatch                                                                   | Validates       |
| input (scripts CSV or array, actor IDs, settings). Calculates total video     |                 |
| count. Checks quota: does workspace have enough video credits? Creates        |                 |
| BatchJob in PENDING. Emits BatchCreatedEvent.                                 |                 |
| StartBatch                                                                    | PENDING         |
| → RUNNING. Iterates BatchItems, calls CreateVideo + QueueVideoGeneration for |                 |
| each. Uses chunked dispatch (50 at a time) to avoid overwhelming the queue.   |                 |
| CancelBatch                                                                   | Cancels         |
| all QUEUED items. PROCESSING items are flagged — worker checks cancellation  |                 |
| flag before each polling cycle.                                               |                 |
| RetryFailedItems                                                              | Re-queues       |
| all FAILED BatchItems in a batch. Creates new video jobs.                     |                 |
| ExportBatchResults                                                            | Generates       |
| a ZIP manifest (presigned R2 URLs for all READY videos). Returns signed       |                 |
| download URL. ZIP assembly is a background job.                               |                 |

### Batch Orchestration Pattern

Batch does NOT generate all
videos simultaneously. It uses a rate-limited dispatcher that respects HeyGen
API rate limits (configurable, default: 10 concurrent jobs per workspace).
BullMQ concurrency settings enforce this at the queue level.

•
video-generation queue: concurrency 10 global, 2 per
workspace (workspaceId as queue group key)

•BatchStatusUpdater: subscribes to VideoGeneratedEvent
and VideoFailedEvent, increments appropriate BatchJob counters. When readyCount

+ failedCount === totalCount, transitions BatchJob to COMPLETED or PARTIAL.

## 4.8 Editor Module

|  **Responsibility: video composition metadata, caption

| generation, export job management** |
| ----------------------------------- |

The Editor module does NOT do
video rendering on the server during editing. The Remotion editor in the
browser renders the preview in real-time. The server is responsible for: (1)
storing the composition config, (2) kicking off server-side Remotion Lambda
renders when the user clicks Export, (3) managing export job status and
delivering the final file.

### Entities

•
Composition entity: id, videoId, workspaceId, config
(JSONB — Remotion composition JSON: tracks, captions, overlays, music, brand
settings), version (auto-increment on save), updatedAt

•
ExportJob entity: id, compositionId, format
(MP4|GIF|WEBM), quality (HIGH|MEDIUM|LOW), aspectRatio, status, outputUrl,
lambdaJobId, createdAt, completedAt

•
Caption entity: id, videoId, startMs, endMs, text,
speakerLabel — generated by Whisper

### Commands

| **Command**                                                            | **Notes** |
| ---------------------------------------------------------------------------- | --------------- |
| SaveComposition                                                              | Upserts         |
| Composition config. Versions the config (stores last 10 versions for undo).  |                 |
| Debounced — client calls this on every meaningful edit, so handler must be  |                 |
| idempotent and fast.                                                         |                 |
| GenerateCaptions                                                             | Downloads       |
| raw video audio from R2. Sends to Whisper API via ITranscriptionPort. Stores |                 |
| Caption entities. Emits CaptionsGeneratedEvent. Returns jobId (async).       |                 |
| StartExport                                                                  | Creates         |
| ExportJob in PENDING. Dispatches to export-render BullMQ queue. Returns      |                 |
| jobId.                                                                       |                 |
| GetExportStatus                                                              | Query           |
| — returns current ExportJob status and outputUrl when READY.                |                 |
| RevertCompositionVersion                                                     | Rolls           |
| composition back to a previous version snapshot.                             |                 |

### Export Render Processor (apps/worker/)

|  ExportRenderProcessor.process(job:
  Job<{ exportJobId: string }>):    1. Load ExportJob + Composition + Video
  entities  2. Download raw video from R2  3. Build Remotion composition props from
  Composition.config  4. Call Remotion Lambda render API:  renderMediaOnLambda({ composition,
  inputProps, codec, quality })  5. Poll Lambda status until done  6. Download rendered output from Lambda S3  7. Upload to R2 exports/ prefix  8. Update ExportJob: status=READY,
  outputUrl (signed 24h URL)  9. Emit ExportReadyEvent { exportJobId,
  workspaceId }  → Notification module sends

| email/webhook |
| ------------- |

## 4.9 Analytics Module

|  **Responsibility: performance data ingestion from Meta,

| metrics aggregation, hook scoring, insight generation** |
| ------------------------------------------------------- |

### Entities

•
AdPerformanceSnapshot entity: id, videoId, campaignId,
workspaceId, platform, date (daily granularity), impressions, clicks, ctr,
hookRate (3-sec view rate), spend, reach, frequency, createdAt

•
HookLeaderboard entity: derived view (not a table) —
materialized from AdPerformanceSnapshot grouped by hookText

•
InsightRecord entity: id, workspaceId, type (enum:
ACTOR_PERFORMANCE | HOOK_ANGLE | AUDIENCE | TIMING), insight (JSONB),
generatedAt, isRead

### Commands & Queries

| **Handler**                                                          | **Type** | **Notes** |
| -------------------------------------------------------------------------- | -------------- | --------------- |
| SyncMetaAdPerformance                                                      | Command        | Background      |
| job (daily cron + on-demand). Calls Meta Marketing API via IMetaAdsClient. |                |                 |
| Upserts AdPerformanceSnapshot by (videoId, date). Idempotent.              |                |                 |
| GenerateInsights                                                           | Command        | Calls           |
| Claude with aggregated performance data. Outputs typed InsightRecord       |                |                 |
| entities. Runs weekly per workspace.                                       |                |                 |
| GetWorkspaceAnalytics                                                      | Query          | Aggregated      |
| metrics with date filter. Returns total impressions, avg CTR, best actor,  |                |                 |
| best hook angle.                                                           |                |                 |
| GetCampaignAnalytics                                                       | Query          | Campaign-scoped |
| version. Per-video breakdown table.                                        |                |                 |
| GetHookLeaderboard                                                         | Query          | Ranked          |
| hooks by avg hook rate. Filterable by date range and campaign.             |                |                 |
| GetActorPerformance                                                        | Query          | Per-actor       |
| CTR + hook rate, workspace-scoped.                                         |                |                 |
| GetAdLibraryFeed                                                           | Query          | Platform-wide   |
| (anonymized) winning ad formats for the current week. Sourced from Meta Ad |                |                 |
| Library API pull (separate cron). NOT workspace-specific data.             |                |                 |

### IMetaAdsClient Port Contract

|  interface IMetaAdsClient
  {  getAdInsights(params: MetaInsightsParams):
  Promise<MetaAdInsight[]>;  getAdAccounts(accessToken: string):
  Promise<MetaAdAccount[]>;  validateAccess(accessToken: string):
  Promise`<boolean>`; }   interface
  MetaInsightsParams {  adAccountId: string;  accessToken: string;  dateRange: { since: string; until: string
  }; // YYYY-MM-DD  fields: string[]; // impressions, clicks, ctr,

| video_avg_time_watched_actions } |
| -------------------------------- |

## 4.10 Billing Module

|  **Responsibility: Stripe integration, plan management,

| video quota enforcement, credit purchases** |
| ------------------------------------------- |

### Entities

•
Subscription entity: id, workspaceId,
stripeSubscriptionId, stripeCustomerId, plan (FREE|STARTER|PRO|AGENCY), status
(ACTIVE|PAST_DUE|CANCELED|TRIALING), currentPeriodStart, currentPeriodEnd,
cancelAtPeriodEnd

•
VideoCredit entity: id, workspaceId, totalCredits,
usedCredits, resetAt (billing cycle), purchasedCredits (add-ons, do not reset)

•
Invoice entity: id, workspaceId, stripeInvoiceId,
amount, currency, status, pdfUrl, createdAt

### Quota Enforcement

Video quota is enforced by
QuotaGuard — a middleware class injected into any route that creates a video or
batch. It does not throw HTTP errors — it returns a Result type that the
handler checks. This keeps quota logic testable and decoupled from HTTP.

|  class QuotaGuard {  constructor(@inject(TOKENS.BillingRepository) private billing:
  IBillingRepository) {}    async checkVideoQuota(workspaceId: string):
  Promise`<QuotaResult>` {  const credits = await
  this.billing.getVideoCredits(workspaceId);  const remaining = credits.totalCredits +
  credits.purchasedCredits - credits.usedCredits;  if (remaining <= 0) return

| QuotaResult.exceeded(remaining);  return QuotaResult.ok(remaining);  } } |
| ------------------------------------------------------------------------ |

### Plan Limits (enforced by PlanGuard middleware)

| **Limit** | **Free** | **Starter ($49)**  |  **Pro ($149)** | **Agency (custom)** |           |
| --------------- | -------------- | ------------------------------------------------ | ------------------------- | --------- |
| Videos          |                |                                                  |                           |           |
| / month         | 3              | 20                                               | 100                       | Unlimited |
| Batch           |                |                                                  |                           |           |
| mode            | No             | No                                               | Yes                       | Yes       |
| API             |                |                                                  |                           |           |
| access          | No             | No                                               | Yes                       | Yes       |
| Custom          |                |                                                  |                           |           |
| actors          | No             | No                                               | 1                         | Unlimited |
| Team            |                |                                                  |                           |           |
| seats           | 1              | 1                                                | 3                         | Unlimited |
| Meta            |                |                                                  |                           |           |
| connect         | No             | Yes                                              | Yes                       | Yes       |
| Brand           |                |                                                  |                           |           |
| Kit             | No             | Yes                                              | Yes                       | Yes       |
| White           |                |                                                  |                           |           |
| label           | No             | No                                               | No                        | Yes       |

### Commands

•
CreateSubscription — Stripe Checkout session creation,
redirect URL returned

•
HandleStripeWebhook — Processes: invoice.paid,
customer.subscription.updated, customer.subscription.deleted. Updates
Subscription entity and VideoCredit accordingly.

•
PurchaseCredits — Creates Stripe PaymentIntent for
one-time credit pack. On success: increments purchasedCredits.

•
CancelSubscription — Sets cancelAtPeriodEnd=true on
Stripe. Does not immediately cancel.

•
ReactivateSubscription — Clears cancelAtPeriodEnd on
Stripe.

## 4.11 Notification Module

|  **Responsibility: email notifications, in-app

| notifications, webhooks, Slack integration** |
| -------------------------------------------- |

Notification is a pure
subscriber module. It has no commands called by other modules directly. It
subscribes to domain events from the event bus and reacts accordingly.

### Event Subscriptions → Actions

| **Domain Event**                                                    | **Notification Action** |
| ------------------------------------------------------------------------- | ----------------------------- |
| UserRegisteredEvent                                                       | Send                          |
| welcome email with email verification link                                |                               |
| PasswordResetRequestedEvent                                               | Send                          |
| password reset email                                                      |                               |
| MemberInvitedEvent                                                        | Send                          |
| workspace invite email with accept link                                   |                               |
| VideoGeneratedEvent                                                       | In-app                        |
| notification. If batch: increment batch counter. If standalone: push      |                               |
| notification if enabled.                                                  |                               |
| VideoFailedEvent                                                          | In-app                        |
| notification with retry CTA. Email if user has email-on-failure enabled.  |                               |
| ExportReadyEvent                                                          | In-app                        |
| notification. Email with download link. Slack message if Slack connected. |                               |
| BatchCompletedEvent                                                       | In-app                        |

+ email: "Your batch of N videos is ready. Download ZIP."                                        |
  |  CaptionsGeneratedEvent       |  In-app:
  "Captions ready — open editor to review."                                                      |
  |  QuotaWarningEvent            |  80%
  usage warning. Email + in-app. 100% = email + in-app with upgrade CTA.                              |

### Entities

•
InAppNotification entity: id, workspaceId, userId,
type, title, body, ctaUrl, isRead, createdAt

•
NotificationPreference entity: userId,
emailOnVideoReady, emailOnBatchComplete, emailOnFailure, weeklyDigest,
slackWebhookUrl

# 5. Infrastructure Layer

## 5.1 Database Schema Design (PostgreSQL via Prisma)

All tables use UUIDs
(gen_random_uuid()) for primary keys. All tables have createdAt and updatedAt
timestamps. Soft deletes use deletedAt nullable timestamp — no hard deletes
except where explicitly noted. All foreign keys have explicit ON DELETE actions
defined.

### Key Indexes

| **Table** | **Indexes** |
| --------------- | ----------------- |
| videos          | campaignId        |

+ status (composite), workspaceId + status, providerJobId (unique sparse)  |
  |  ad_performance_snapshots  |  videoId
+ date (unique composite), workspaceId + date, campaignId + date              |
  |  scripts                   |  campaignId,
  workspaceId + status                                                      |
  |  batch_items               |  batchJobId
+ status (composite)                                                       |
  |  actors                    |  vibes[]
  (GIN index), providerType + isActive                                          |
  |  in_app_notifications      |  userId
+ isRead + createdAt (composite for notification feed query)                   |
  |  prompt_templates          |  name
+ isActive (unique partial index)                                                |

## 5.2 Queue Architecture (BullMQ on Redis)

| **Queue Name**                           | **Processor**        | **Concurrency** | **Retry Policy** |
| ---------------------------------------------- | -------------------------- | --------------------- | ---------------------- |
| video-generation                               | VideoGenerationProcessor   | 10                    |                        |
| global / 2 per workspace                       | 3                          |                       |                        |
| retries, exponential backoff (30s, 120s, 600s) |                            |                       |                        |
| export-render                                  | ExportRenderProcessor      | 5                     |                        |
| global                                         | 2                          |                       |                        |
| retries, 60s fixed backoff                     |                            |                       |                        |
| caption-generation                             | CaptionGenerationProcessor | 10                    |                        |
| global                                         | 2                          |                       |                        |
| retries, 30s backoff                           |                            |                       |                        |
| meta-sync                                      | MetaAdSyncProcessor        | 3                     |                        |
| global                                         | 3                          |                       |                        |
| retries, 5min backoff                          |                            |                       |                        |
| actor-catalog-sync                             | ActorCatalogSyncProcessor  | 1                     |                        |
| global                                         | 2                          |                       |                        |
| retries, no backoff                            |                            |                       |                        |
| batch-export-zip                               | BatchZipProcessor          | 3                     |                        |
| global                                         | 1                          |                       |                        |
| retry                                          |                            |                       |                        |
| email                                          | EmailProcessor             | 20                    |                        |
| global                                         | 3                          |                       |                        |
| retries, 10s backoff                           |                            |                       |                        |

### Dead Letter Queue

All queues have a corresponding
{queue-name}:dlq queue. Jobs that exhaust retries are moved there
automatically. A separate admin endpoint allows inspecting and replaying DLQ
jobs. DLQ jobs older than 30 days are purged by a daily cron.

## 5.3 Caching Strategy (Redis)

| **Cache Key Pattern**                                        | **TTL** | **What is cached** |
| ------------------------------------------------------------------ | ------------- | ------------------------ |
| actor:catalog:{workspaceId}                                        | 1             |                          |
| hour                                                               | Filtered      |                          |
| actor list for a workspace (invalidated on SyncActorCatalog)       |               |                          |
| prompt:template:{name}                                             | 5             |                          |
| min                                                                | Active        |                          |
| prompt template body                                               |               |                          |
| workspace:{id}:quota                                               | 5             |                          |
| min                                                                | VideoCredit   |                          |
| snapshot (invalidated on video creation and purchase)              |               |                          |
| user:{id}:session                                                  | 15            |                          |
| min                                                                | Parsed        |                          |
| JWT claims for session-level data (avoids DB hit on every request) |               |                          |
| analytics:{workspaceId}:{dateRange}                                | 30            |                          |
| min                                                                | Aggregated    |                          |
| analytics query result                                             |               |                          |
| meta:ad:library:feed                                               | 6             |                          |
| hours                                                              | Platform-wide |                          |
| ad library feed (expensive Meta API call)                          |               |                          |

## 5.4 Storage (Cloudflare R2)

| **Prefix**                  | **Contents** | **Access** |
| --------------------------------- | ------------------ | ---------------- |
| videos/raw/{videoId}              | Original           |                  |
| generated video from HeyGen       | Private.           |                  |
| Signed URLs, 2h expiry.           |                    |                  |
| videos/exports/{exportJobId}      | Remotion-rendered  |                  |
| export files                      | Private.           |                  |
| Signed URLs, 24h expiry.          |                    |                  |
| videos/batch-zips/{batchJobId}    | Batch              |                  |
| ZIP downloads                     | Private.           |                  |
| Signed URLs, 24h expiry.          |                    |                  |
| brand-kit/{workspaceId}/logos/    | Workspace          |                  |
| logos (all variants)              | Private.           |                  |
| Signed URLs, 7d expiry.           |                    |                  |
| actors/{actorId}/preview          | Actor              |                  |
| preview videos                    | Public-read        |                  |
| CDN (no auth needed)              |                    |                  |
| editor/audio/{videoId}            | Extracted          |                  |
| audio for Whisper transcription   | Private.           |                  |
| Deleted after captions generated. |                    |                  |

## 5.5 Event Bus (In-Process)

The event bus is an in-process
typed event emitter for MVP. It is designed to be swapped for a real message
broker (Redis Streams, SQS) without changing any publisher or subscriber code —
only the IEventBus adapter changes.

|  interface IEventBus {  publish`<T extends DomainEvent>`(event:
  T): Promise`<void>`;  subscribe`<T extends DomainEvent>`(  eventType: string,  handler: (event: T) =>
  Promise`<void>`  ): void; }   // All domain events
  extend DomainEvent: abstract class

| DomainEvent {  readonly occurredAt: Date = new Date();  abstract readonly eventType: string; } |
| ---------------------------------------------------------------------------------------------- |

# 6. API Layer Design

## 6.1 HTTP API Structure (Hono)

The API is versioned from day
one. All routes are prefixed with /api/v1/. The Hono app is composed in
server.ts from injected routers — the app factory function takes routers as
parameters, not imports.

### Route Map

| **Method** | **Path**                           | **Handler**             | **Auth**     |
| ---------------- | ---------------------------------------- | ----------------------------- | ------------------ |
| POST             | /auth/register                           | RegisterWithEmailHandler      | Public             |
| POST             | /auth/login                              | LoginWithEmailHandler         | Public             |
| POST             | /auth/logout                             | LogoutHandler                 | JWT                |
| POST             | /auth/refresh                            | RefreshTokenHandler           | Cookie             |
| GET              | /auth/me                                 | GetCurrentUserHandler         | JWT                |
| POST             | /auth/password/reset-request             | RequestPasswordResetHandler   | Public             |
| POST             | /auth/password/reset                     | ResetPasswordHandler          | Public             |
| GET              | /auth/verify-email/:token                | VerifyEmailHandler            | Public             |
| POST             | /auth/oauth/google                       | LoginWithGoogleHandler        | Public             |
| POST             | /auth/oauth/meta                         | LoginWithMetaHandler          | Public             |
| GET              | /workspaces/current                      | GetWorkspaceHandler           | JWT                |
| PATCH            | /workspaces/current                      | UpdateWorkspaceHandler        | JWT+ADMIN          |
| POST             | /workspaces/current/onboarding           | CompleteOnboardingStepHandler | JWT                |
| GET              | /workspaces/current/members              | ListMembersHandler            | JWT                |
| POST             | /workspaces/current/members/invite       | InviteMemberHandler           | JWT+ADMIN          |
| PATCH            | /workspaces/current/members/:userId/role | UpdateMemberRoleHandler       | JWT+OWNER          |
| DELETE           | /workspaces/current/members/:userId      | RemoveMemberHandler           | JWT+ADMIN          |
| GET              | /campaigns                               | ListCampaignsHandler          | JWT                |
| POST             | /campaigns                               | CreateCampaignHandler         | JWT                |
| GET              | /campaigns/:id                           | GetCampaignHandler            | JWT                |
| PATCH            | /campaigns/:id                           | UpdateCampaignHandler         | JWT                |
| POST             | /campaigns/:id/activate                  | ActivateCampaignHandler       | JWT                |
| POST             | /campaigns/:id/pause                     | PauseCampaignHandler          | JWT                |
| POST             | /campaigns/:id/archive                   | ArchiveCampaignHandler        | JWT                |
| POST             | /campaigns/:id/scripts/generate          | GenerateScriptsHandler        | JWT+QUOTA          |
| GET              | /campaigns/:id/scripts                   | ListScriptsHandler            | JWT                |
| POST             | /scripts/:id/lock                        | LockScriptHandler             | JWT                |
| POST             | /scripts/:id/regenerate                  | RegenerateScriptHandler       | JWT+QUOTA          |
| PATCH            | /scripts/:id                             | UpdateScriptManuallyHandler   | JWT                |
| GET              | /actors                                  | ListActorsHandler             | JWT                |
| GET              | /actors/:id                              | GetActorHandler               | JWT                |
| GET              | /actors/:id/preview                      | GetActorPreviewHandler        | JWT                |
| POST             | /campaigns/:id/videos                    | CreateVideoHandler            | JWT+QUOTA          |
| POST             | /videos/:id/generate                     | QueueVideoGenerationHandler   | JWT                |
| POST             | /videos/:id/retry                        | RetryVideoHandler             | JWT                |
| GET              | /videos/:id                              | GetVideoHandler               | JWT                |
| GET              | /campaigns/:id/videos                    | ListCampaignVideosHandler     | JWT                |
| DELETE           | /videos/:id                              | DeleteVideoHandler            | JWT                |
| POST             | /batches                                 | CreateBatchHandler            | JWT+PLAN:PRO+QUOTA |
| POST             | /batches/:id/start                       | StartBatchHandler             | JWT                |
| POST             | /batches/:id/cancel                      | CancelBatchHandler            | JWT                |
| POST             | /batches/:id/retry-failed                | RetryFailedBatchItemsHandler  | JWT                |
| GET              | /batches/:id/export                      | ExportBatchResultsHandler     | JWT                |
| PUT              | /videos/:id/composition                  | SaveCompositionHandler        | JWT                |
| POST             | /videos/:id/captions/generate            | GenerateCaptionsHandler       | JWT                |
| POST             | /videos/:id/exports                      | StartExportHandler            | JWT                |
| GET              | /exports/:id/status                      | GetExportStatusHandler        | JWT                |
| GET              | /analytics/workspace                     | GetWorkspaceAnalyticsHandler  | JWT                |
| GET              | /analytics/campaigns/:id                 | GetCampaignAnalyticsHandler   | JWT                |
| GET              | /analytics/hooks/leaderboard             | GetHookLeaderboardHandler     | JWT                |
| GET              | /analytics/actors/performance            | GetActorPerformanceHandler    | JWT                |
| GET              | /analytics/ad-library                    | GetAdLibraryFeedHandler       | JWT                |
| GET              | /brand-kit                               | GetBrandKitHandler            | JWT                |
| PUT              | /brand-kit                               | UpdateBrandKitHandler         | JWT+ADMIN          |
| GET              | /billing/subscription                    | GetSubscriptionHandler        | JWT                |
| POST             | /billing/checkout                        | CreateCheckoutSessionHandler  | JWT                |
| POST             | /billing/credits/purchase                | PurchaseCreditsHandler        | JWT                |
| POST             | /billing/cancel                          | CancelSubscriptionHandler     | JWT+OWNER          |
| GET              | /billing/invoices                        | ListInvoicesHandler           | JWT                |
| POST             | /webhooks/stripe                         | StripeWebhookHandler          | Stripe-Sig         |
| GET              | /notifications                           | ListNotificationsHandler      | JWT                |
| POST             | /notifications/read-all                  | MarkAllReadHandler            | JWT                |
| GET              | /settings/integrations                   | GetIntegrationsHandler        | JWT                |
| POST             | /settings/integrations/meta/connect      | ConnectMetaHandler            | JWT                |
| DELETE           | /settings/integrations/meta              | DisconnectMetaHandler         | JWT                |
| GET              | /settings/api-keys                       | ListApiKeysHandler            | JWT                |
| POST             | /settings/api-keys                       | CreateApiKeyHandler           | JWT+ADMIN          |
| DELETE           | /settings/api-keys/:id                   | RevokeApiKeyHandler           | JWT+ADMIN          |

## 6.2 Middleware Stack (applied in order)

•

1. RequestId — generates a unique requestId (UUID),
   attaches to context and response headers (X-Request-Id)

•
2. Logger — logs method, path, requestId, workspaceId
(after auth), duration on response

•
3. CORS — configured per environment. Dev: *, Prod:
explicit origin whitelist.

•
4. RateLimit — Redis-backed sliding window. Default:
100 req/min per IP. Auth endpoints: 10 req/min. Script gen: 20 req/min per
workspace.

•
5. Auth — validates JWT or API key. Populates
context.user and context.workspaceId. Rejects 401 if invalid.

•
6. WorkspaceResolver — loads full Workspace +
Subscription into context.workspace from cache-aside pattern.

•
7. PlanGuard — route-level middleware. Checks if
workspace plan allows the requested operation.

•
8. QuotaGuard — checks video/API credit quota before
generation routes.

•
9. ErrorHandler — catches all unhandled errors. Maps
domain errors to HTTP status codes. Never leaks stack traces in production.

## 6.3 Error Mapping

| **Domain Error Class** | **HTTP Status** | **Code**     |
| ---------------------------- | --------------------- | ------------------ |
| NotFoundError                | 404                   | RESOURCE_NOT_FOUND |
| UnauthorizedError            | 401                   | UNAUTHORIZED       |
| ForbiddenError               | 403                   | FORBIDDEN          |
| QuotaExceededError           | 402                   | QUOTA_EXCEEDED     |
| PlanRestrictedError          | 403                   | PLAN_RESTRICTED    |
| ValidationError              | 422                   | VALIDATION_FAILED  |
| ConflictError                | 409                   | CONFLICT           |
| ExternalServiceError         | 502                   | UPSTREAM_ERROR     |
| InternalError                | 500                   | INTERNAL_ERROR     |

# 7. Testing Strategy (TDD-First)

Every handler is written
test-first. The test file exists before the implementation file. This is
enforced by CI — a PR that adds a handler file without a corresponding .spec.ts
file is rejected by a lint rule.

## 7.1 Test Pyramid

| **Layer**                                                    | **Type** | **What to test** | **Tools** |
| ------------------------------------------------------------------ | -------------- | ---------------------- | --------------- |
| Domain                                                             | Unit           | Entity                 |                 |
| business rules, value object validation, state machine transitions | bun:test,      |                        |                 |
| no mocks needed                                                    |                |                        |                 |
| Command                                                            |                |                        |                 |
| Handlers                                                           | Unit           | Handler                |                 |
| logic with all dependencies mocked via injected fakes              | bun:test,      |                        |                 |
| InMemory repositories, Fake ports                                  |                |                        |                 |
| Query                                                              |                |                        |                 |
| Handlers                                                           | Unit           | Query                  |                 |
| logic, data mapping, filter/sort behavior                          | bun:test,      |                        |                 |
| InMemory repositories                                              |                |                        |                 |
| Repository                                                         | Integration    | Prisma                 |                 |
| queries against real PostgreSQL (test DB)                          | bun:test,      |                        |                 |
| test database, prisma migrate                                      |                |                        |                 |
| Adapter                                                            | Integration    | HTTP                   |                 |
| client adapters against mocked external APIs (nock/msw)            | bun:test,      |                        |                 |
| msw for HTTP interception                                          |                |                        |                 |
| API                                                                |                |                        |                 |
| Routes                                                             | E2E            | Full                   |                 |
| HTTP request → response cycle, real DB, mocked external services  | bun:test,      |                        |                 |
| supertest-equivalent for Hono                                      |                |                        |                 |

## 7.2 Test Infrastructure Conventions

•
InMemoryRepository`<T>` — base class. All modules
have an InMemory implementation of their IRepository interface. Stored in a
Map<string, T>. Fully synchronous. Implements all interface methods.

•
FakeVideoGenerator — IVideoGenerator implementation
that returns instant fake providerJobId and immediately returns
"done" status. Used in all handler tests that touch video generation.

•
FakeEmailAdapter — IEmailPort implementation that
stores sent emails in an array. Tests assert email.sent array contents.

•
MockEventBus — IEventBus implementation that stores
published events in an array. Tests assert eventBus.published contains expected
event types and payloads.

•
buildUser(), buildWorkspace(), buildCampaign(),
buildVideo() — factory functions in @repo/test-utils. Return valid entity
instances with sensible defaults. Accept partial overrides.

## 7.3 Example Handler Test Structure

|  //
  create-video.handler.spec.ts describe('CreateVideoHandler',
  () => {  let handler: CreateVideoHandler;  let videoRepo: InMemoryVideoRepository;  let scriptRepo: InMemoryScriptRepository;  let quotaGuard: FakeQuotaGuard;  let eventBus: MockEventBus;    beforeEach(() => {  videoRepo = new
  InMemoryVideoRepository();  scriptRepo = new
  InMemoryScriptRepository();  quotaGuard = new FakeQuotaGuard({
  hasQuota: true });  eventBus = new MockEventBus();  handler = new
  CreateVideoHandler(videoRepo, scriptRepo, quotaGuard, eventBus);  });    it('creates video in DRAFT state when
  script is LOCKED', async () => {  const script = buildScript({ status:
  'LOCKED' });  await scriptRepo.save(script);    const result = await handler.execute({  scriptId: script.id,  actorId: uuid(),  workspaceId: uuid(),  campaignId: uuid(),  aspectRatio: AspectRatio.NINE_SIXTEEN,  });    expect(result.status).toBe('DRAFT');  expect(eventBus.published).toContainEventOfType('VideoCreatedEvent');  });    it('throws VideoQuotaExceededError when
  quota is exhausted', async () => {  quotaGuard.hasQuota = false;  await expect(handler.execute({ ...
  })).rejects.toThrow(VideoQuotaExceededError);  });    it('throws ScriptNotLockedError when script
  is in DRAFT state', async () => {  const script = buildScript({ status:
  'DRAFT' });  await scriptRepo.save(script);  await expect(handler.execute({ scriptId:

| script.id, ... })).rejects.toThrow(ScriptNotLockedError);  }); }); |
| ------------------------------------------------------------------ |

# 8. Deployment & Observability

## 8.1 Environment Configuration

All environment variables are
validated at startup via Zod schema in @repo/config. The application will not
start if any required variable is missing or invalid. No process.env scattered
through the codebase — all config is accessed through the injected Config
service.

|  //
  packages/config/env.schema.ts export const envSchema =
  z.object({  NODE_ENV: z.enum(['development', 'test',
  'production']),  PORT: z.coerce.number().default(3000),  DATABASE_URL: z.string().url(),  REDIS_URL: z.string().url(),  JWT_PRIVATE_KEY: z.string().min(1),  JWT_PUBLIC_KEY: z.string().min(1),  ANTHROPIC_API_KEY:
  z.string().startsWith("sk-ant-"),  VIDEO_PROVIDER: z.enum(['heygen',
  'did']).default('heygen'),  HEYGEN_API_KEY: z.string().min(1),  R2_ACCOUNT_ID: z.string().min(1),  R2_ACCESS_KEY_ID: z.string().min(1),  R2_SECRET_ACCESS_KEY: z.string().min(1),  R2_BUCKET_NAME: z.string().min(1),  STRIPE_SECRET_KEY:
  z.string().startsWith("sk_"),  STRIPE_WEBHOOK_SECRET:
  z.string().startsWith("whsec_"),  RESEND_API_KEY:
  z.string().startsWith("re_"),  META_APP_ID: z.string().min(1),  META_APP_SECRET: z.string().min(1),  REMOTION_AWS_REGION:

| z.string().default("us-east-1"), }); |
| ------------------------------------ |

## 8.2 Structured Logging (Pino)

Every log line is JSON. Every
log line includes: requestId, workspaceId (when available), userId (when
available), timestamp, level, message. Logs are shipped to a log aggregator
(Axiom or Logtail). No console.log anywhere in production code.

•
Info: request received, request completed, job started,
job completed, domain event published

•
Warn: quota approaching 80%, retry attempt, slow query
(>500ms), external API degraded

•
Error: unhandled exception, external API failure, job
exhausted retries, Stripe webhook parsing failure

## 8.3 Health Checks

|  GET /health → 200 { status: "ok",
  version: "1.0.0", uptime: 123 } GET /health/ready → 200 if DB + Redis reachable, 503
  otherwise GET /health/live → 200 always (process is alive check for

| k8s) |
| ---- |

## 8.4 Key Metrics to Instrument

•
video_generation_duration_seconds — histogram, labeled
by provider, aspect_ratio

•
video_generation_total — counter, labeled by status
(success|failure), provider

•
script_generation_duration_seconds — histogram

•
api_request_duration_seconds — histogram, labeled by
method, route, status_code

•
queue_depth — gauge per queue name, scraped every 30s

•
quota_usage_percent — gauge per workspace, scraped on
each quota check

•
active_workspaces_24h — daily active workspace count

## 8.5 Infrastructure (Production)

| **Component**                                                      | **Service** | **Notes** |
| ------------------------------------------------------------------------ | ----------------- | --------------- |
| API                                                                      |                   |                 |
| Server                                                                   | Railway           |                 |
| or Fly.io                                                                | Bun               |                 |
| runtime container. 2 replicas minimum. Health check /health/ready.       |                   |                 |
| Worker                                                                   | Railway           |                 |
| or Fly.io                                                                | Separate          |                 |
| deployment from API. Scales independently based on queue depth.          |                   |                 |
| Database                                                                 | Neon              |                 |
| (PostgreSQL)                                                             | Serverless        |                 |
| PostgreSQL. Branching for staging/dev. Connection pooling via PgBouncer. |                   |                 |
| Redis                                                                    | Upstash           |                 |
| Redis                                                                    | Serverless        |                 |
| Redis. Used for queues (BullMQ), cache, session store, rate limiting.    |                   |                 |
| Object                                                                   |                   |                 |
| Storage                                                                  | Cloudflare        |                 |
| R2                                                                       | Zero              |                 |
| egress cost. S3-compatible. CDN for public assets (actor previews).      |                   |                 |
| Email                                                                    | Resend            | Transactional   |
| email. React Email templates.                                            |                   |                 |
| Monitoring                                                               | Axiom             |                 |

+ Sentry     |  Axiom
  for structured logs, Sentry for error tracking and performance.                                 |
  |  CI/CD             |  GitHub
  Actions     |  On
  PR: lint, typecheck, test. On merge to main: deploy to staging. Tagged
  release: deploy to prod.  |

# 9. Security Considerations

## 9.1 Authentication Security

•
JWT: RS256 asymmetric signing. Public key is public,
private key is secret. Short-lived access tokens (15 min) prevent long exposure
windows.

•
Refresh tokens: Opaque, stored in Redis,
httpOnly+Secure+SameSite=Strict cookie. Token rotation on every use.
Compromised token → invalidate entire session family (refresh token family
tracking).

•
Passwords: Argon2id with time=3, memory=65536,
parallelism=4 parameters. Never stored or logged in any form.

•
API keys: SHA-256 hash stored in DB, prefix stored for
display. Raw key shown exactly once on creation.

## 9.2 Authorization

•
Every command handler checks workspaceId from JWT
matches the requested resource's workspaceId. Never trust workspaceId from
request body.

•
Role checks for sensitive operations (OWNER for plan
changes, ADMIN for member management) are in the handler, not in the router.

•
API key scopes: read (GET only), write (POST/PATCH),
admin (all including billing). Scope validation in auth middleware.

## 9.3 Input Validation

•
All inputs validated via Zod schemas at the router
level before reaching handlers. Invalid input never reaches domain layer.

•
File upload limits: 50MB max per upload. File type
validation by magic bytes, not just extension.

•
SQL injection: impossible via Prisma parameterized
queries. Raw queries forbidden.

•
Prompt injection in script generation:
productDescription and targetAudience are sanitized before interpolation into
Claude prompts. Length limits enforced (productDescription max 2000 chars).

## 9.4 Rate Limiting Details

| **Endpoint Group** | **Limit** | **Window** |
| ------------------------ | --------------- | ---------------- |
| Auth                     |                 |                  |
| (login, register)        | 10              |                  |
| requests                 | 1               |                  |
| minute per IP            |                 |                  |
| Password                 |                 |                  |
| reset request            | 3               |                  |
| requests                 | 15              |                  |
| minutes per IP           |                 |                  |
| Script                   |                 |                  |
| generation               | 20              |                  |
| requests                 | 1               |                  |
| minute per workspace     |                 |                  |
| Video                    |                 |                  |
| generation               | 30              |                  |
| requests                 | 1               |                  |
| minute per workspace     |                 |                  |
| General                  |                 |                  |
| API                      | 120             |                  |
| requests                 | 1               |                  |
| minute per workspace     |                 |                  |
| Stripe                   |                 |                  |
| webhook                  | No              |                  |
| rate limit               | Validated       |                  |
| by signature             |                 |                  |

## 9.5 Stripe Webhook Security

The Stripe webhook handler
validates the Stripe-Signature header using the webhook secret before
processing any payload. Raw body (not parsed) is used for signature
verification. Invalid signatures return 400 immediately.

# 10. Conventions & Non-Negotiables

## 10.1 Code Conventions

•
No any type. TypeScript strict mode enabled. No
ts-ignore.

•
No direct throw in handlers — use Result<T, E>
pattern for expected failure paths. Only throw for truly unexpected errors.

•
Handler classes have exactly one public method:
execute(command) or execute(query). No other public methods.

•
No business logic in routers. Routers only: parse
request, call handler, format response.

•
No direct database calls in handlers. All persistence
through repository interfaces.

•
All external API calls go through an adapter class,
never inline in handlers.

•
Every adapter has an interface. Every interface has at
least one fake/stub implementation.

•
Enums are string enums, not numeric. Easier to debug in
DB and logs.

•
Domain events are immutable after creation. No setters
on event classes.

## 10.2 File Naming

| **Artifact**                    | **Convention**         |
| ------------------------------------- | ---------------------------- |
| Entities                              | video.entity.ts              |
| Interfaces/Ports                      | video-generator.port.ts,     |
| video.repository.ts                   |                              |
| Command                               |                              |
| DTOs                                  | create-video.command.ts      |
| Command                               |                              |
| Handlers                              | create-video.handler.ts      |
| Command                               |                              |
| Tests                                 | create-video.handler.spec.ts |
| Query                                 |                              |
| DTOs                                  | get-video.query.ts           |
| Infrastructure                        |                              |
| adapters                              | prisma-video.repository.ts,  |
| heygen-video-generator.ts             |                              |
| Routers                               | video.router.ts              |
| Domain                                |                              |
| events                                | video.events.ts              |
| (all events for a domain in one file) |                              |
| Error                                 |                              |
| classes                               | video.errors.ts              |
| (all errors for a domain in one file) |                              |

## 10.3 Build & CI Gates

•
bun typecheck — zero TypeScript errors

•
bun lint — ESLint with @typescript-eslint/strict
config. No warnings allowed.

•
bun test — all tests pass, minimum 80% coverage on
application/ layer

•
prisma validate — schema valid

•
Custom lint rule: every
modules/{name}/application/commands/**/*.handler.ts must have a matching
.spec.ts file

•
Docker build must succeed before deployment

|  **This document is the ground truth.** *If it's not in this spec, it doesn't

| get built. If it gets built, it's in this spec.* |
| ------------------------------------------------ |

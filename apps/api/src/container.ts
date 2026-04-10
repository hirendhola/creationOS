import "reflect-metadata";
import { container } from "tsyringe";
import type { Env } from "@repo/config";
import type { Logger } from "@repo/logger";
import { TOKENS } from "./shared/tokens.js";

// ── Infrastructure ────────────────────────────────────────────────────────────
import { createPrismaClient } from "./infrastructure/database/prisma.client.js";
import { createRedisClient, type RedisClient } from "./infrastructure/cache/redis.client.js";
import type { PrismaClient } from "@prisma/client";
import { R2StorageClient } from "./infrastructure/storage/r2.client.js";
import { InProcessEventBus } from "./infrastructure/event-bus/event-bus.js";
import { ClaudeClient } from "./infrastructure/ai/claude.client.js";
import { HeyGenClient } from "./infrastructure/ai/heygen.client.js";
import { MetaAdsClient } from "./infrastructure/meta/meta-ads.client.js";
import { ResendEmailClient } from "./infrastructure/email/resend.client.js";
import { createStripeClient } from "./infrastructure/billing/stripe.client.js";
import { createQueues } from "./infrastructure/queue/queues.js";

// ── Auth module ───────────────────────────────────────────────────────────────
import { PrismaUserRepository } from "./modules/auth/infrastructure/prisma-user.repository.js";
import { RedisSessionStore } from "./modules/auth/infrastructure/redis-session.store.js";
import { RegisterHandler } from "./modules/auth/application/commands/register.handler.js";
import { LoginHandler, LogoutHandler, RefreshTokenHandler } from "./modules/auth/application/commands/login.handler.js";
import { VerifyEmailHandler, ForgotPasswordHandler, ResetPasswordHandler } from "./modules/auth/application/commands/email.handler.js";
import { CreateApiKeyHandler, RevokeApiKeyHandler } from "./modules/auth/application/commands/api-key.handler.js";
import { GetCurrentUserHandler, ListApiKeysHandler } from "./modules/auth/application/queries/auth.queries.js";

// ── Workspace module ─────────────────────────────────────────────────────────────
import { PrismaWorkspaceRepository } from "./modules/workspace/infrastructure/prisma-workspace.repository.js";
import {
  CreateWorkspaceHandler, UpdateWorkspaceHandler, DeleteWorkspaceHandler,
  InviteMemberHandler, AcceptInviteHandler, ChangeMemberRoleHandler, RemoveMemberHandler,
} from "./modules/workspace/application/commands/workspace.handlers.js";
import { GetWorkspaceHandler, ListMyWorkspacesHandler, ListMembersHandler } from "./modules/workspace/application/queries/workspace.queries.js";
import { MetaOAuthCallbackHandler } from "./modules/workspace/application/commands/meta-oauth.handler.js";

// ── Campaign module ─────────────────────────────────────────────────────────────
import { PrismaCampaignRepository } from "./modules/campaign/infrastructure/prisma-campaign.repository.js";
import {
  CreateCampaignHandler, UpdateCampaignHandler, LaunchCampaignHandler,
  PauseCampaignHandler, ArchiveCampaignHandler, DeleteCampaignHandler,
} from "./modules/campaign/application/commands/campaign.handlers.js";
import { GetCampaignHandler, ListCampaignsHandler } from "./modules/campaign/application/queries/campaign.queries.js";

// ── Script module ─────────────────────────────────────────────────────────────
import { PrismaScriptRepository } from "./modules/script/infrastructure/prisma-script.repository.js";
import {
  GenerateScriptHandler, UpdateScriptHandler, LockScriptHandler,
  ArchiveScriptHandler, ScoreHooksHandler,
} from "./modules/script/application/commands/script.handlers.js";
import { GetScriptHandler, ListScriptsHandler } from "./modules/script/application/queries/script.queries.js";

// ── Actor module ──────────────────────────────────────────────────────────────
import { PrismaActorRepository } from "./modules/actor/infrastructure/prisma-actor.repository.js";
import {
  SyncActorCatalogHandler, CreateCustomActorHandler, DeleteActorHandler,
} from "./modules/actor/application/commands/actor.handlers.js";
import { GetActorHandler, ListActorsHandler } from "./modules/actor/application/queries/actor.queries.js";

// ── Video module ──────────────────────────────────────────────────────────────
import { PrismaVideoRepository } from "./modules/video/infrastructure/prisma-video.repository.js";
import {
  CreateVideoHandler, GenerateVideoHandler, UpdateVideoStatusHandler, DeleteVideoHandler,
} from "./modules/video/application/commands/video.handlers.js";
import { GetVideoHandler, ListVideosHandler } from "./modules/video/application/queries/video.queries.js";

// ── Phase 7 modules ────────────────────────────────────────────────────────────
import { CreateBatchJobHandler, CancelBatchJobHandler } from "./modules/batch/application/commands/batch.handlers.js";
import { GetBatchJobHandler, ListBatchJobsHandler } from "./modules/batch/application/queries/batch.queries.js";
import { UpsertBrandKitHandler, GetBrandKitHandler } from "./modules/brand-kit/application/brand-kit.handlers.js";
import {
  GetSubscriptionHandler, GetVideoCreditsHandler, CheckQuotaHandler,
  HandleStripeWebhookHandler, ListInvoicesHandler,
} from "./modules/billing/application/billing.handlers.js";
import {
  GetCompositionHandler, UpdateCompositionHandler, RequestExportHandler,
  GetExportJobHandler, ListExportJobsHandler,
} from "./modules/editor/application/editor.handlers.js";
import {
  GetPerformanceDataHandler, GetInsightsHandler,
  MarkInsightReadHandler, GenerateInsightHandler,
} from "./modules/analytics/application/analytics.handlers.js";
import {
  GetNotificationsHandler, MarkAllReadHandler,
  GetNotificationPreferencesHandler, UpdateNotificationPreferencesHandler,
} from "./modules/notification/application/notification.handlers.js";

export interface ContainerDeps {
  prisma: PrismaClient;
  redis: RedisClient;
  env: Env;
  logger: Logger;
}

/**
 * DI Composition Root
 *
 * Accepts pre-created Prisma + Redis instances so main.ts owns the lifecycle
 * (connect, healthcheck, graceful disconnect) without opening duplicate connections.
 *
 * Returns the same prisma + redis for use in health/metrics endpoints.
 */
export function buildContainer(deps: ContainerDeps): { prisma: PrismaClient; redis: RedisClient; queues: ReturnType<typeof createQueues> } {
  const { prisma, redis, env, logger } = deps;

  // ── Infrastructure — Singleton ─────────────────────────────────────────────
  container.registerInstance(TOKENS.PrismaClient, prisma);
  container.registerInstance(TOKENS.RedisClient, redis);

  const r2 = new R2StorageClient(env);
  container.registerInstance(TOKENS.R2Client, r2);

  // ── AI Clients — Singleton ─────────────────────────────────────────────────

  const claude = new ClaudeClient(env);
  container.registerInstance(TOKENS.ClaudeClient, claude);

  const heygen = new HeyGenClient(env);
  container.registerInstance(TOKENS.HeyGenClient, heygen);

  const metaAds = new MetaAdsClient(env);
  container.registerInstance(TOKENS.MetaAdsClient, metaAds);

  const resend = new ResendEmailClient(env);
  container.registerInstance(TOKENS.ResendClient, resend);

  const stripe = createStripeClient(env);
  container.registerInstance(TOKENS.StripeClient, stripe);

  // ── Event Bus — Singleton ─────────────────────────────────────────────────

  const eventBus = new InProcessEventBus(logger);
  container.registerInstance(TOKENS.EventBus, eventBus);

  // ── BullMQ Queues — Singleton ─────────────────────────────────────────────

  const queues = createQueues({
    host: new URL(env.REDIS_URL).hostname,
    port: parseInt(new URL(env.REDIS_URL).port || "6379"),
    password: new URL(env.REDIS_URL).password || undefined,
    tls: env.REDIS_URL.startsWith("rediss://") ? {} : undefined,
  });

  container.registerInstance(TOKENS.VideoGenerationQueue, queues.videoGeneration);
  container.registerInstance(TOKENS.ExportRenderQueue, queues.exportRender);
  container.registerInstance(TOKENS.CaptionGenerationQueue, queues.captionGeneration);
  container.registerInstance(TOKENS.MetaSyncQueue, queues.metaSync);
  container.registerInstance(TOKENS.ActorCatalogSyncQueue, queues.actorCatalogSync);
  container.registerInstance(TOKENS.BatchExportZipQueue, queues.batchExportZip);
  container.registerInstance(TOKENS.EmailQueue, queues.email);

  // ── Auth Module ──────────────────────────────────────────────────────────────

  // Infrastructure ports (Singleton)
  container.registerSingleton(TOKENS.UserRepository, PrismaUserRepository);
  container.registerSingleton(TOKENS.SessionStore, RedisSessionStore);

  // Config + Logger instances (needed by handlers)
  container.registerInstance(TOKENS.Config, env);
  container.registerInstance(TOKENS.Logger, logger);

  // Command handlers (Transient — fresh per request)
  container.register(TOKENS.RegisterHandler, { useClass: RegisterHandler });
  container.register(TOKENS.LoginHandler, { useClass: LoginHandler });
  container.register(TOKENS.LogoutHandler, { useClass: LogoutHandler });
  container.register(TOKENS.RefreshTokenHandler, { useClass: RefreshTokenHandler });
  container.register(TOKENS.VerifyEmailHandler, { useClass: VerifyEmailHandler });
  container.register(TOKENS.ForgotPasswordHandler, { useClass: ForgotPasswordHandler });
  container.register(TOKENS.ResetPasswordHandler, { useClass: ResetPasswordHandler });
  container.register(TOKENS.CreateApiKeyHandler, { useClass: CreateApiKeyHandler });
  container.register(TOKENS.RevokeApiKeyHandler, { useClass: RevokeApiKeyHandler });

  // Query handlers (Transient)
  container.register(TOKENS.GetCurrentUserHandler, { useClass: GetCurrentUserHandler });
  container.register(TOKENS.ListApiKeysHandler, { useClass: ListApiKeysHandler });

  // ── Workspace Module ──────────────────────────────────────────────────────────────

  container.registerSingleton(TOKENS.WorkspaceRepository, PrismaWorkspaceRepository);

  container.register(TOKENS.CreateWorkspaceHandler, { useClass: CreateWorkspaceHandler });
  container.register(TOKENS.UpdateWorkspaceHandler, { useClass: UpdateWorkspaceHandler });
  container.register(TOKENS.DeleteWorkspaceHandler, { useClass: DeleteWorkspaceHandler });
  container.register(TOKENS.InviteMemberHandler, { useClass: InviteMemberHandler });
  container.register(TOKENS.AcceptInviteHandler, { useClass: AcceptInviteHandler });
  container.register(TOKENS.ChangeMemberRoleHandler, { useClass: ChangeMemberRoleHandler });
  container.register(TOKENS.RemoveMemberHandler, { useClass: RemoveMemberHandler });
  container.register(TOKENS.GetWorkspaceHandler, { useClass: GetWorkspaceHandler });
  container.register(TOKENS.ListMyWorkspacesHandler, { useClass: ListMyWorkspacesHandler });
  container.register(TOKENS.ListMembersHandler, { useClass: ListMembersHandler });
  container.register(MetaOAuthCallbackHandler, { useClass: MetaOAuthCallbackHandler });

  // ── Campaign Module ──────────────────────────────────────────────────────────────

  container.registerSingleton(TOKENS.CampaignRepository, PrismaCampaignRepository);

  container.register(TOKENS.CreateCampaignHandler, { useClass: CreateCampaignHandler });
  container.register(TOKENS.UpdateCampaignHandler, { useClass: UpdateCampaignHandler });
  container.register(TOKENS.LaunchCampaignHandler, { useClass: LaunchCampaignHandler });
  container.register(TOKENS.PauseCampaignHandler, { useClass: PauseCampaignHandler });
  container.register(TOKENS.ArchiveCampaignHandler, { useClass: ArchiveCampaignHandler });
  container.register(TOKENS.DeleteCampaignHandler, { useClass: DeleteCampaignHandler });
  container.register(TOKENS.GetCampaignHandler, { useClass: GetCampaignHandler });
  container.register(TOKENS.ListCampaignsHandler, { useClass: ListCampaignsHandler });

  // ── Script Module ──────────────────────────────────────────────────────────────

  container.registerSingleton(TOKENS.ScriptRepository, PrismaScriptRepository);

  container.register(TOKENS.GenerateScriptHandler, { useClass: GenerateScriptHandler });
  container.register(TOKENS.UpdateScriptHandler, { useClass: UpdateScriptHandler });
  container.register(TOKENS.LockScriptHandler, { useClass: LockScriptHandler });
  container.register(TOKENS.ArchiveScriptHandler, { useClass: ArchiveScriptHandler });
  container.register(TOKENS.ScoreHooksHandler, { useClass: ScoreHooksHandler });
  container.register(TOKENS.GetScriptHandler, { useClass: GetScriptHandler });
  container.register(TOKENS.ListScriptsHandler, { useClass: ListScriptsHandler });

  // ── Actor Module ──────────────────────────────────────────────────────────────

  container.registerSingleton(TOKENS.ActorRepository, PrismaActorRepository);
  // TOKENS.VideoGenerator + TOKENS.HookScorer + TOKENS.ScriptGenerator registered when
  // infra adapters (HeyGen, Claude) are wired in Phase 6.

  container.register(TOKENS.SyncActorCatalogHandler, { useClass: SyncActorCatalogHandler });
  container.register(TOKENS.CreateCustomActorHandler, { useClass: CreateCustomActorHandler });
  container.register(TOKENS.DeleteActorHandler, { useClass: DeleteActorHandler });
  container.register(TOKENS.GetActorHandler, { useClass: GetActorHandler });
  container.register(TOKENS.ListActorsHandler, { useClass: ListActorsHandler });

  // ── Video Module ──────────────────────────────────────────────────────────────

  container.registerSingleton(TOKENS.VideoRepository, PrismaVideoRepository);

  container.register(TOKENS.CreateVideoHandler, { useClass: CreateVideoHandler });
  container.register(TOKENS.GenerateVideoHandler, { useClass: GenerateVideoHandler });
  container.register(TOKENS.UpdateVideoStatusHandler, { useClass: UpdateVideoStatusHandler });
  container.register(TOKENS.DeleteVideoHandler, { useClass: DeleteVideoHandler });
  container.register(TOKENS.GetVideoHandler, { useClass: GetVideoHandler });
  container.register(TOKENS.ListVideosHandler, { useClass: ListVideosHandler });

  // ── Batch Module ──────────────────────────────────────────────────────────────
  container.register(TOKENS.CreateBatchJobHandler, { useClass: CreateBatchJobHandler });
  container.register(TOKENS.CancelBatchJobHandler, { useClass: CancelBatchJobHandler });
  container.register(TOKENS.GetBatchJobHandler, { useClass: GetBatchJobHandler });
  container.register(TOKENS.ListBatchJobsHandler, { useClass: ListBatchJobsHandler });

  // ── Brand Kit Module ──────────────────────────────────────────────────────────
  container.register(TOKENS.UpsertBrandKitHandler, { useClass: UpsertBrandKitHandler });
  container.register(TOKENS.GetBrandKitHandler, { useClass: GetBrandKitHandler });

  // ── Billing Module ─────────────────────────────────────────────────────────────
  container.register(TOKENS.GetSubscriptionHandler, { useClass: GetSubscriptionHandler });
  container.register(TOKENS.GetVideoCreditsHandler, { useClass: GetVideoCreditsHandler });
  container.register(TOKENS.CheckQuotaHandler, { useClass: CheckQuotaHandler });
  container.register(TOKENS.HandleStripeWebhookHandler, { useClass: HandleStripeWebhookHandler });
  container.register(TOKENS.ListInvoicesHandler, { useClass: ListInvoicesHandler });

  // ── Editor Module ─────────────────────────────────────────────────────────────
  container.register(TOKENS.GetCompositionHandler, { useClass: GetCompositionHandler });
  container.register(TOKENS.UpdateCompositionHandler, { useClass: UpdateCompositionHandler });
  container.register(TOKENS.RequestExportHandler, { useClass: RequestExportHandler });
  container.register(TOKENS.GetExportJobHandler, { useClass: GetExportJobHandler });
  container.register(TOKENS.ListExportJobsHandler, { useClass: ListExportJobsHandler });

  // ── Analytics Module ─────────────────────────────────────────────────────────────
  container.register(TOKENS.GetPerformanceDataHandler, { useClass: GetPerformanceDataHandler });
  container.register(TOKENS.GetInsightsHandler, { useClass: GetInsightsHandler });
  container.register(TOKENS.MarkInsightReadHandler, { useClass: MarkInsightReadHandler });
  container.register(TOKENS.GenerateInsightHandler, { useClass: GenerateInsightHandler });

  // ── Notification Module ────────────────────────────────────────────────────────────
  container.register(TOKENS.GetNotificationsHandler, { useClass: GetNotificationsHandler });
  container.register(TOKENS.MarkAllReadHandler, { useClass: MarkAllReadHandler });
  container.register(TOKENS.GetNotificationPreferencesHandler, { useClass: GetNotificationPreferencesHandler });
  container.register(TOKENS.UpdateNotificationPreferencesHandler, { useClass: UpdateNotificationPreferencesHandler });

  return { prisma, redis, queues };
}

/** Convenience: create all infra, build container, return everything. */
export function bootstrapInfraAndContainer(env: Env, logger: Logger) {
  const prisma = createPrismaClient();
  const redis = createRedisClient(env);
  return buildContainer({ prisma, redis, env, logger });
}

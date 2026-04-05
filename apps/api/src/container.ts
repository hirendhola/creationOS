import "reflect-metadata";
import { container } from "tsyringe";
import type { Env } from "@repo/config";
import type { Logger } from "@repo/logger";
import { TOKENS } from "./shared/tokens.js";

// ── Infrastructure ────────────────────────────────────────────────────────────
import { createPrismaClient } from "./infrastructure/database/prisma.client.js";
import { createRedisClient } from "./infrastructure/cache/redis.client.js";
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

// ── Campaign module ─────────────────────────────────────────────────────────────
import { PrismaCampaignRepository } from "./modules/campaign/infrastructure/prisma-campaign.repository.js";
import {
  CreateCampaignHandler, UpdateCampaignHandler, LaunchCampaignHandler,
  PauseCampaignHandler, ArchiveCampaignHandler, DeleteCampaignHandler,
} from "./modules/campaign/application/commands/campaign.handlers.js";
import { GetCampaignHandler, ListCampaignsHandler } from "./modules/campaign/application/queries/campaign.queries.js";

/**
 * DI Composition Root
 *
 * This is the ONLY place in the codebase where concrete implementations are
 * bound to their interface tokens. Everything else depends on abstractions.
 *
 * Per spec §3.1:
 *  - Infrastructure: Singleton scope
 *  - Repositories: Singleton scope
 *  - External ports: Singleton scope
 *  - Event bus: Singleton scope
 *  - Command/Query handlers: Transient scope (created fresh per call)
 *  - Routers: Singleton scope
 */
export function buildContainer(env: Env, logger: Logger) {
  // ── Infrastructure — Singleton ─────────────────────────────────────────────

  const prisma = createPrismaClient();
  container.registerInstance(TOKENS.PrismaClient, prisma);

  const redis = createRedisClient(env);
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

  return container;
}

/**
 * DI Injection Tokens
 *
 * Every interface has a matching Symbol token here.
 * Tokens prevent string-based injection magic — they are typed Symbol constants.
 * The container.ts binds concrete implementations to these tokens.
 *
 * Convention: token name = interface name without the leading "I"
 */
export const TOKENS = {
  // ── Infrastructure ───────────────────────────────────────────────────────
  PrismaClient: Symbol("PrismaClient"),
  RedisClient: Symbol("RedisClient"),
  R2Client: Symbol("R2Client"),
  BullMQConnection: Symbol("BullMQConnection"),
  EventBus: Symbol("IEventBus"),

  // ── AI / External Providers ───────────────────────────────────────────────
  ClaudeClient: Symbol("ClaudeClient"),
  HeyGenClient: Symbol("HeyGenClient"),
  DIDClient: Symbol("DIDClient"),
  WhisperClient: Symbol("WhisperClient"),
  MetaAdsClient: Symbol("IMetaAdsClient"),
  ResendClient: Symbol("ResendClient"),

  // ── Config + Logger ───────────────────────────────────────────────────────
  Config: Symbol("Config"),
  Logger: Symbol("Logger"),

  // ── Ports — Auth ─────────────────────────────────────────────────────────
  UserRepository: Symbol("IUserRepository"),
  SessionStore: Symbol("ISessionStore"),
  EmailPort: Symbol("IEmailPort"),

  // ── Auth Command Handlers ─────────────────────────────────────────────────
  RegisterHandler: Symbol("RegisterHandler"),
  LoginHandler: Symbol("LoginHandler"),
  LogoutHandler: Symbol("LogoutHandler"),
  RefreshTokenHandler: Symbol("RefreshTokenHandler"),
  VerifyEmailHandler: Symbol("VerifyEmailHandler"),
  ForgotPasswordHandler: Symbol("ForgotPasswordHandler"),
  ResetPasswordHandler: Symbol("ResetPasswordHandler"),
  CreateApiKeyHandler: Symbol("CreateApiKeyHandler"),
  RevokeApiKeyHandler: Symbol("RevokeApiKeyHandler"),

  // ── Auth Query Handlers ───────────────────────────────────────────────────
  GetCurrentUserHandler: Symbol("GetCurrentUserHandler"),
  ListApiKeysHandler: Symbol("ListApiKeysHandler"),

  // ── Workspace Command Handlers ───────────────────────────────────────────
  CreateWorkspaceHandler: Symbol("CreateWorkspaceHandler"),
  UpdateWorkspaceHandler: Symbol("UpdateWorkspaceHandler"),
  DeleteWorkspaceHandler: Symbol("DeleteWorkspaceHandler"),
  InviteMemberHandler: Symbol("InviteMemberHandler"),
  AcceptInviteHandler: Symbol("AcceptInviteHandler"),
  ChangeMemberRoleHandler: Symbol("ChangeMemberRoleHandler"),
  RemoveMemberHandler: Symbol("RemoveMemberHandler"),

  // ── Workspace Query Handlers ───────────────────────────────────────────
  GetWorkspaceHandler: Symbol("GetWorkspaceHandler"),
  ListMyWorkspacesHandler: Symbol("ListMyWorkspacesHandler"),
  ListMembersHandler: Symbol("ListMembersHandler"),

  // ── Campaign Command Handlers ───────────────────────────────────────────
  CreateCampaignHandler: Symbol("CreateCampaignHandler"),
  UpdateCampaignHandler: Symbol("UpdateCampaignHandler"),
  LaunchCampaignHandler: Symbol("LaunchCampaignHandler"),
  PauseCampaignHandler: Symbol("PauseCampaignHandler"),
  ArchiveCampaignHandler: Symbol("ArchiveCampaignHandler"),
  DeleteCampaignHandler: Symbol("DeleteCampaignHandler"),

  // ── Campaign Query Handlers ───────────────────────────────────────────
  GetCampaignHandler: Symbol("GetCampaignHandler"),
  ListCampaignsHandler: Symbol("ListCampaignsHandler"),

  // ── Ports — Workspace ─────────────────────────────────────────────────────
  WorkspaceRepository: Symbol("IWorkspaceRepository"),

  // ── Ports — Campaign ──────────────────────────────────────────────────────
  CampaignRepository: Symbol("ICampaignRepository"),

  // ── Ports — Script ────────────────────────────────────────────────────────
  ScriptRepository: Symbol("IScriptRepository"),
  ScriptGenerator: Symbol("IScriptGenerator"),
  HookScorer: Symbol("IHookScorer"),
  PromptTemplateRepository: Symbol("IPromptTemplateRepository"),

  // ── Ports — Actor ─────────────────────────────────────────────────────────
  ActorRepository: Symbol("IActorRepository"),

  // ── Ports — Video ─────────────────────────────────────────────────────────
  VideoRepository: Symbol("IVideoRepository"),
  VideoGenerator: Symbol("IVideoGenerator"),
  VideoStorage: Symbol("IVideoStorage"),

  // ── Script Command Handlers ────────────────────────────────────────────────
  GenerateScriptHandler: Symbol("GenerateScriptHandler"),
  UpdateScriptHandler: Symbol("UpdateScriptHandler"),
  LockScriptHandler: Symbol("LockScriptHandler"),
  ArchiveScriptHandler: Symbol("ArchiveScriptHandler"),
  ScoreHooksHandler: Symbol("ScoreHooksHandler"),

  // ── Script Query Handlers ──────────────────────────────────────────────────
  GetScriptHandler: Symbol("GetScriptHandler"),
  ListScriptsHandler: Symbol("ListScriptsHandler"),

  // ── Actor Command Handlers ─────────────────────────────────────────────────
  SyncActorCatalogHandler: Symbol("SyncActorCatalogHandler"),
  CreateCustomActorHandler: Symbol("CreateCustomActorHandler"),
  DeleteActorHandler: Symbol("DeleteActorHandler"),

  // ── Actor Query Handlers ───────────────────────────────────────────────────
  GetActorHandler: Symbol("GetActorHandler"),
  ListActorsHandler: Symbol("ListActorsHandler"),

  // ── Video Command Handlers ─────────────────────────────────────────────────
  CreateVideoHandler: Symbol("CreateVideoHandler"),
  GenerateVideoHandler: Symbol("GenerateVideoHandler"),
  UpdateVideoStatusHandler: Symbol("UpdateVideoStatusHandler"),
  DeleteVideoHandler: Symbol("DeleteVideoHandler"),

  // ── Video Query Handlers ───────────────────────────────────────────────────
  GetVideoHandler: Symbol("GetVideoHandler"),
  ListVideosHandler: Symbol("ListVideosHandler"),

  // ── Ports — Batch ─────────────────────────────────────────────────────────
  BatchJobRepository: Symbol("IBatchJobRepository"),

  // ── Ports — Editor ────────────────────────────────────────────────────────
  CompositionRepository: Symbol("ICompositionRepository"),
  ExportJobRepository: Symbol("IExportJobRepository"),
  TranscriptionPort: Symbol("ITranscriptionPort"),

  // ── Ports — Analytics ─────────────────────────────────────────────────────
  AnalyticsRepository: Symbol("IAnalyticsRepository"),

  // ── Ports — Billing ───────────────────────────────────────────────────────
  BillingRepository: Symbol("IBillingRepository"),
  StripeClient: Symbol("StripeClient"),

  // ── Ports — Notification ──────────────────────────────────────────────────
  NotificationRepository: Symbol("INotificationRepository"),

  // ── Guards ────────────────────────────────────────────────────────────────
  QuotaGuard: Symbol("QuotaGuard"),
  PlanGuard: Symbol("PlanGuard"),

  // ── Queues ────────────────────────────────────────────────────────────────
  VideoGenerationQueue: Symbol("VideoGenerationQueue"),
  ExportRenderQueue: Symbol("ExportRenderQueue"),
  CaptionGenerationQueue: Symbol("CaptionGenerationQueue"),
  MetaSyncQueue: Symbol("MetaSyncQueue"),
  ActorCatalogSyncQueue: Symbol("ActorCatalogSyncQueue"),
  BatchExportZipQueue: Symbol("BatchExportZipQueue"),
  EmailQueue: Symbol("EmailQueue"),

  // ── Batch Module ───────────────────────────────────────────────────────────
  CreateBatchJobHandler: Symbol("CreateBatchJobHandler"),
  CancelBatchJobHandler: Symbol("CancelBatchJobHandler"),
  GetBatchJobHandler: Symbol("GetBatchJobHandler"),
  ListBatchJobsHandler: Symbol("ListBatchJobsHandler"),

  // ── Brand Kit Module ───────────────────────────────────────────────────────
  UpsertBrandKitHandler: Symbol("UpsertBrandKitHandler"),
  GetBrandKitHandler: Symbol("GetBrandKitHandler"),

  // ── Billing Module ─────────────────────────────────────────────────────────
  GetSubscriptionHandler: Symbol("GetSubscriptionHandler"),
  GetVideoCreditsHandler: Symbol("GetVideoCreditsHandler"),
  CheckQuotaHandler: Symbol("CheckQuotaHandler"),
  HandleStripeWebhookHandler: Symbol("HandleStripeWebhookHandler"),
  ListInvoicesHandler: Symbol("ListInvoicesHandler"),

  // ── Editor Module ──────────────────────────────────────────────────────────
  GetCompositionHandler: Symbol("GetCompositionHandler"),
  UpdateCompositionHandler: Symbol("UpdateCompositionHandler"),
  RequestExportHandler: Symbol("RequestExportHandler"),
  GetExportJobHandler: Symbol("GetExportJobHandler"),
  ListExportJobsHandler: Symbol("ListExportJobsHandler"),

  // ── Analytics Module ───────────────────────────────────────────────────────
  GetPerformanceDataHandler: Symbol("GetPerformanceDataHandler"),
  GetInsightsHandler: Symbol("GetInsightsHandler"),
  MarkInsightReadHandler: Symbol("MarkInsightReadHandler"),
  GenerateInsightHandler: Symbol("GenerateInsightHandler"),

  // ── Notification Module ────────────────────────────────────────────────────
  GetNotificationsHandler: Symbol("GetNotificationsHandler"),
  MarkAllReadHandler: Symbol("MarkAllReadHandler"),
  GetNotificationPreferencesHandler: Symbol("GetNotificationPreferencesHandler"),
  UpdateNotificationPreferencesHandler: Symbol("UpdateNotificationPreferencesHandler"),
} as const;

export type TokenKey = keyof typeof TOKENS;

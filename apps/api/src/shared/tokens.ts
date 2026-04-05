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
} as const;

export type TokenKey = keyof typeof TOKENS;

/**
 * @repo/types — Shared TypeScript enums and Zod schemas
 *
 * All domain enums are string enums (not numeric) per spec §10.1.
 * Easier to debug in DB and logs.
 */

// ─── Platform & Campaign ──────────────────────────────────────────────────────

export enum AdPlatform {
  META = "META",
  TIKTOK = "TIKTOK",
  YOUTUBE = "YOUTUBE",
  INSTAGRAM = "INSTAGRAM",
}

export enum CampaignGoal {
  BRAND_AWARENESS = "BRAND_AWARENESS",
  LEAD_GENERATION = "LEAD_GENERATION",
  CONVERSIONS = "CONVERSIONS",
  TRAFFIC = "TRAFFIC",
  APP_INSTALLS = "APP_INSTALLS",
  VIDEO_VIEWS = "VIDEO_VIEWS",
}

export enum CampaignStatus {
  DRAFT = "DRAFT",
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  ARCHIVED = "ARCHIVED",
}

// ─── Script ───────────────────────────────────────────────────────────────────

export enum ScriptStatus {
  DRAFT = "DRAFT",
  LOCKED = "LOCKED",
  ARCHIVED = "ARCHIVED",
}

export enum ScriptAngle {
  PAIN_POINT = "PAIN_POINT",
  SOCIAL_PROOF = "SOCIAL_PROOF",
  CURIOSITY = "CURIOSITY",
  DIRECT_OFFER = "DIRECT_OFFER",
  COMPARISON = "COMPARISON",
}

export enum Tone {
  PROFESSIONAL = "PROFESSIONAL",
  CASUAL = "CASUAL",
  ENERGETIC = "ENERGETIC",
  EMPATHETIC = "EMPATHETIC",
  HUMOROUS = "HUMOROUS",
  URGENT = "URGENT",
}

export type ToneHint = Tone;

export enum HookConfidence {
  HIGH = "HIGH",
  MEDIUM = "MEDIUM",
  LOW = "LOW",
}

// ─── Actor ────────────────────────────────────────────────────────────────────

export enum ActorProviderType {
  HEYGEN = "HEYGEN",
  DID = "DID",
  CUSTOM = "CUSTOM",
}

export enum ActorGender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  NON_BINARY = "NON_BINARY",
}

export enum ActorAgeGroup {
  TEEN = "TEEN",
  YOUNG_ADULT = "YOUNG_ADULT",
  ADULT = "ADULT",
  MIDDLE_AGED = "MIDDLE_AGED",
  SENIOR = "SENIOR",
}

export enum ActorVibe {
  PROFESSIONAL = "PROFESSIONAL",
  FRIENDLY = "FRIENDLY",
  AUTHORITATIVE = "AUTHORITATIVE",
  ENERGETIC = "ENERGETIC",
  CALM = "CALM",
  RELATABLE = "RELATABLE",
}

export enum ActorSetting {
  OFFICE = "OFFICE",
  HOME = "HOME",
  STUDIO = "STUDIO",
  OUTDOOR = "OUTDOOR",
  ABSTRACT = "ABSTRACT",
}

// ─── Video ────────────────────────────────────────────────────────────────────

export enum VideoStatus {
  DRAFT = "DRAFT",
  QUEUED = "QUEUED",
  PROCESSING = "PROCESSING",
  READY = "READY",
  FAILED = "FAILED",
}

export enum AspectRatio {
  NINE_SIXTEEN = "NINE_SIXTEEN",   // 9:16  — Vertical (TikTok, Reels, Stories)
  ONE_ONE = "ONE_ONE",             // 1:1   — Square (Feed posts)
  SIXTEEN_NINE = "SIXTEEN_NINE",   // 16:9  — Landscape (YouTube, TV)
}

export enum BackgroundType {
  COLOR = "COLOR",
  IMAGE = "IMAGE",
  VIDEO = "VIDEO",
  TRANSPARENT = "TRANSPARENT",
}

// ─── Batch ────────────────────────────────────────────────────────────────────

export enum BatchJobStatus {
  PENDING = "PENDING",
  RUNNING = "RUNNING",
  PARTIAL = "PARTIAL",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  CANCELED = "CANCELED",
}

export enum BatchItemStatus {
  PENDING = "PENDING",
  QUEUED = "QUEUED",
  PROCESSING = "PROCESSING",
  READY = "READY",
  FAILED = "FAILED",
  CANCELED = "CANCELED",
}

// ─── Editor & Export ──────────────────────────────────────────────────────────

export enum ExportFormat {
  MP4 = "MP4",
  GIF = "GIF",
  WEBM = "WEBM",
}

export enum ExportQuality {
  HIGH = "HIGH",
  MEDIUM = "MEDIUM",
  LOW = "LOW",
}

export enum ExportJobStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  READY = "READY",
  FAILED = "FAILED",
}

// ─── Workspace & Auth ─────────────────────────────────────────────────────────

export enum WorkspacePlan {
  FREE = "FREE",
  STARTER = "STARTER",
  PRO = "PRO",
  AGENCY = "AGENCY",
}

export enum WorkspaceMemberRole {
  OWNER = "OWNER",
  ADMIN = "ADMIN",
  EDITOR = "EDITOR",
  VIEWER = "VIEWER",
}

export enum ApiKeyScope {
  READ = "READ",
  WRITE = "WRITE",
  ADMIN = "ADMIN",
}

export enum SubscriptionStatus {
  ACTIVE = "ACTIVE",
  PAST_DUE = "PAST_DUE",
  CANCELED = "CANCELED",
  TRIALING = "TRIALING",
  INCOMPLETE = "INCOMPLETE",
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export enum InsightType {
  ACTOR_PERFORMANCE = "ACTOR_PERFORMANCE",
  HOOK_ANGLE = "HOOK_ANGLE",
  AUDIENCE = "AUDIENCE",
  TIMING = "TIMING",
}

// ─── Plan Limits (used by PlanGuard) ─────────────────────────────────────────

export const PLAN_LIMITS = {
  [WorkspacePlan.FREE]: {
    videosPerMonth: 3,
    batchMode: false,
    apiAccess: false,
    customActors: 0,
    teamSeats: 1,
    metaConnect: false,
    brandKit: false,
    whiteLabel: false,
  },
  [WorkspacePlan.STARTER]: {
    videosPerMonth: 20,
    batchMode: false,
    apiAccess: false,
    customActors: 0,
    teamSeats: 1,
    metaConnect: true,
    brandKit: true,
    whiteLabel: false,
  },
  [WorkspacePlan.PRO]: {
    videosPerMonth: 100,
    batchMode: true,
    apiAccess: true,
    customActors: 1,
    teamSeats: 3,
    metaConnect: true,
    brandKit: true,
    whiteLabel: false,
  },
  [WorkspacePlan.AGENCY]: {
    videosPerMonth: Infinity,
    batchMode: true,
    apiAccess: true,
    customActors: Infinity,
    teamSeats: Infinity,
    metaConnect: true,
    brandKit: true,
    whiteLabel: true,
  },
} as const satisfies Record<WorkspacePlan, PlanLimit>;

export interface PlanLimit {
  videosPerMonth: number;
  batchMode: boolean;
  apiAccess: boolean;
  customActors: number;
  teamSeats: number;
  metaConnect: boolean;
  brandKit: boolean;
  whiteLabel: boolean;
}

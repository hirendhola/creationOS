import {
  VideoStatus,
  AspectRatio,
  ScriptStatus,
  ScriptAngle,
  Tone,
  WorkspacePlan,
  WorkspaceMemberRole,
  CampaignStatus,
  CampaignGoal,
  AdPlatform,
} from "@repo/types";

// ─── ID helper ────────────────────────────────────────────────────────────────

let _counter = 0;
function nextId(): string {
  _counter++;
  return `test-id-${_counter.toString().padStart(4, "0")}`;
}

export function uuid(): string {
  return nextId();
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface TestUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerifiedAt: Date | null;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export function buildUser(overrides: Partial<TestUser> = {}): TestUser {
  return {
    id: uuid(),
    email: `user-${nextId()}@example.com`,
    name: "Test User",
    avatarUrl: null,
    emailVerifiedAt: new Date(),
    passwordHash: "$argon2id$example_hash",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ─── Workspace ────────────────────────────────────────────────────────────────

export interface TestWorkspace {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  plan: WorkspacePlan;
  ownerId: string;
  settings: Record<string, unknown>;
  onboardingStep: number;
  createdAt: Date;
  updatedAt: Date;
}

export function buildWorkspace(overrides: Partial<TestWorkspace> = {}): TestWorkspace {
  const id = uuid();
  return {
    id,
    name: "Test Workspace",
    slug: `test-workspace-${id}`,
    logoUrl: null,
    plan: WorkspacePlan.FREE,
    ownerId: uuid(),
    settings: {},
    onboardingStep: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ─── WorkspaceMember ──────────────────────────────────────────────────────────

export interface TestWorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceMemberRole;
  invitedAt: Date;
  joinedAt: Date | null;
}

export function buildWorkspaceMember(overrides: Partial<TestWorkspaceMember> = {}): TestWorkspaceMember {
  return {
    id: uuid(),
    workspaceId: uuid(),
    userId: uuid(),
    role: WorkspaceMemberRole.EDITOR,
    invitedAt: new Date(),
    joinedAt: new Date(),
    ...overrides,
  };
}

// ─── Campaign ─────────────────────────────────────────────────────────────────

export interface TestCampaign {
  id: string;
  workspaceId: string;
  name: string;
  status: CampaignStatus;
  goal: CampaignGoal;
  platforms: AdPlatform[];
  targetAudience: string;
  productDescription: string;
  metaAdAccountId: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export function buildCampaign(overrides: Partial<TestCampaign> = {}): TestCampaign {
  return {
    id: uuid(),
    workspaceId: uuid(),
    name: "Test Campaign",
    status: CampaignStatus.DRAFT,
    goal: CampaignGoal.CONVERSIONS,
    platforms: [AdPlatform.META],
    targetAudience: "Adults 25-45 interested in productivity",
    productDescription: "A productivity app that helps you get things done.",
    metaAdAccountId: null,
    createdBy: uuid(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ─── Script ───────────────────────────────────────────────────────────────────

export interface TestScript {
  id: string;
  campaignId: string;
  workspaceId: string;
  hookText: string;
  bodyText: string;
  ctaText: string;
  angle: ScriptAngle;
  tone: Tone;
  estimatedDuration: number;
  status: ScriptStatus;
  hookScore: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export function buildScript(overrides: Partial<TestScript> = {}): TestScript {
  return {
    id: uuid(),
    campaignId: uuid(),
    workspaceId: uuid(),
    hookText: "Are you tired of wasting hours on manual tasks?",
    bodyText: "Introducing CreationOS — the platform that automates your creative workflow from brief to finished ad.",
    ctaText: "Start your free trial today.",
    angle: ScriptAngle.PAIN_POINT,
    tone: Tone.PROFESSIONAL,
    estimatedDuration: 30,
    status: ScriptStatus.DRAFT,
    hookScore: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ─── Video ────────────────────────────────────────────────────────────────────

export interface TestVideo {
  id: string;
  campaignId: string;
  workspaceId: string;
  scriptId: string;
  actorId: string;
  status: VideoStatus;
  aspectRatio: AspectRatio;
  backgroundId: string | null;
  voiceSettings: { speed: number; pitch: number; voiceId: string };
  providerJobId: string | null;
  rawVideoUrl: string | null;
  storedVideoUrl: string | null;
  duration: number | null;
  failureReason: string | null;
  retryCount: number;
  maxRetries: number;
  generatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function buildVideo(overrides: Partial<TestVideo> = {}): TestVideo {
  return {
    id: uuid(),
    campaignId: uuid(),
    workspaceId: uuid(),
    scriptId: uuid(),
    actorId: uuid(),
    status: VideoStatus.DRAFT,
    aspectRatio: AspectRatio.NINE_SIXTEEN,
    backgroundId: null,
    voiceSettings: { speed: 1.0, pitch: 0, voiceId: "default" },
    providerJobId: null,
    rawVideoUrl: null,
    storedVideoUrl: null,
    duration: null,
    failureReason: null,
    retryCount: 0,
    maxRetries: 3,
    generatedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

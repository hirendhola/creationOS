import type { WorkspacePlan, WorkspaceMemberRole } from "@repo/types";

export interface IWorkspaceRepository {
  findById(id: string): Promise<WorkspaceRecord | null>;
  findBySlug(slug: string): Promise<WorkspaceRecord | null>;
  findByOwnerId(ownerId: string): Promise<WorkspaceRecord[]>;
  create(data: CreateWorkspaceData): Promise<WorkspaceRecord>;
  update(id: string, data: Partial<UpdateWorkspaceData>): Promise<WorkspaceRecord>;
  softDelete(id: string): Promise<void>;

  // Members
  findMember(workspaceId: string, userId: string): Promise<MemberRecord | null>;
  findMemberByInviteToken(token: string): Promise<MemberRecord | null>;
  listMembers(workspaceId: string): Promise<MemberRecord[]>;
  createMember(data: CreateMemberData): Promise<MemberRecord>;
  updateMember(id: string, data: Partial<UpdateMemberData>): Promise<MemberRecord>;
  removeMember(id: string): Promise<void>;

  // User's workspace list
  findWorkspacesForUser(userId: string): Promise<WorkspaceWithRoleRecord[]>;
}

// ─── Value types ─────────────────────────────────────────────────────────────

export interface WorkspaceRecord {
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
  deletedAt: Date | null;
}

export interface CreateWorkspaceData {
  id?: string;
  name: string;
  slug: string;
  ownerId: string;
  plan?: WorkspacePlan;
  logoUrl?: string;
}

export interface UpdateWorkspaceData {
  name: string;
  slug: string;
  logoUrl: string | null;
  settings: Record<string, unknown>;
  onboardingStep: number;
  plan: WorkspacePlan;
}

export interface MemberRecord {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceMemberRole;
  inviteEmail: string | null;
  inviteToken: string | null;
  invitedAt: Date;
  joinedAt: Date | null;
}

export interface CreateMemberData {
  workspaceId: string;
  userId: string;
  role: WorkspaceMemberRole;
  inviteEmail?: string;
  inviteToken?: string;
}

export interface UpdateMemberData {
  role: WorkspaceMemberRole;
  joinedAt: Date | null;
  inviteToken: string | null;
}

export interface WorkspaceWithRoleRecord extends WorkspaceRecord {
  role: WorkspaceMemberRole;
}

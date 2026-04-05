import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../../shared/tokens.js";
import type {
  IWorkspaceRepository,
  WorkspaceRecord,
  MemberRecord,
  WorkspaceWithRoleRecord,
} from "../../domain/workspace.repository.interface.js";
import { WorkspaceNotFoundError, NotAMemberError } from "../../domain/workspace.errors.js";
import type { WorkspaceMemberRole } from "@repo/types";

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface WorkspaceDto {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  plan: string;
  ownerId: string;
  onboardingStep: number;
  createdAt: string;
}

export interface MemberDto {
  id: string;
  userId: string;
  role: WorkspaceMemberRole;
  inviteEmail: string | null;
  joinedAt: string | null;
}

// ─── GetWorkspace ─────────────────────────────────────────────────────────────

export interface GetWorkspaceQuery {
  workspaceId: string;
  requestingUserId: string;
}

@injectable()
export class GetWorkspaceHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
  ) {}

  async execute(query: GetWorkspaceQuery): Promise<WorkspaceDto> {
    const workspace = await this.workspaces.findById(query.workspaceId);
    if (!workspace) throw new WorkspaceNotFoundError(query.workspaceId);

    // Verify access
    const member = await this.workspaces.findMember(query.workspaceId, query.requestingUserId);
    if (!member) throw new NotAMemberError();

    return toWorkspaceDto(workspace);
  }
}

// ─── ListMyWorkspaces ─────────────────────────────────────────────────────────

export interface ListMyWorkspacesQuery {
  userId: string;
}

export interface WorkspaceWithRoleDto extends WorkspaceDto {
  role: WorkspaceMemberRole;
}

@injectable()
export class ListMyWorkspacesHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
  ) {}

  async execute(query: ListMyWorkspacesQuery): Promise<WorkspaceWithRoleDto[]> {
    const list = await this.workspaces.findWorkspacesForUser(query.userId);
    return list.map((w) => ({ ...toWorkspaceDto(w), role: w.role }));
  }
}

// ─── ListMembers ──────────────────────────────────────────────────────────────

export interface ListMembersQuery {
  workspaceId: string;
  requestingUserId: string;
}

@injectable()
export class ListMembersHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
  ) {}

  async execute(query: ListMembersQuery): Promise<MemberDto[]> {
    const member = await this.workspaces.findMember(query.workspaceId, query.requestingUserId);
    if (!member) throw new NotAMemberError();

    const members = await this.workspaces.listMembers(query.workspaceId);
    return members.map(toMemberDto);
  }
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function toWorkspaceDto(w: WorkspaceRecord): WorkspaceDto {
  return {
    id: w.id,
    name: w.name,
    slug: w.slug,
    logoUrl: w.logoUrl,
    plan: w.plan,
    ownerId: w.ownerId,
    onboardingStep: w.onboardingStep,
    createdAt: w.createdAt.toISOString(),
  };
}

function toMemberDto(m: MemberRecord): MemberDto {
  return {
    id: m.id,
    userId: m.userId,
    role: m.role,
    inviteEmail: m.inviteEmail,
    joinedAt: m.joinedAt?.toISOString() ?? null,
  };
}

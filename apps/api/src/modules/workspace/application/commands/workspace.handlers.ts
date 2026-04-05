import { injectable, inject } from "tsyringe";
import { randomBytes, randomUUID } from "crypto";
import type { IEventBus } from "@repo/events";
import { WorkspacePlan, WorkspaceMemberRole } from "@repo/types";
import { TOKENS } from "../../../../shared/tokens.js";
import type {
  IWorkspaceRepository,
  WorkspaceRecord,
  MemberRecord,
} from "../../domain/workspace.repository.interface.js";
import {
  WorkspaceCreatedEvent,
  WorkspaceUpdatedEvent,
  WorkspaceDeletedEvent,
  MemberInvitedEvent,
  MemberJoinedEvent,
  MemberRoleChangedEvent,
  MemberRemovedEvent,
} from "../../domain/workspace.events.js";
import {
  WorkspaceNotFoundError,
  WorkspaceSlugTakenError,
  NotAMemberError,
  InsufficientRoleError,
  MemberAlreadyExistsError,
  InviteTokenExpiredError,
} from "../../domain/workspace.errors.js";
import { ForbiddenError } from "@repo/errors";

// ─── Role hierarchy (higher index = more privileged) ─────────────────────────
const ROLE_RANK: Record<WorkspaceMemberRole, number> = {
  [WorkspaceMemberRole.VIEWER]: 0,
  [WorkspaceMemberRole.EDITOR]: 1,
  [WorkspaceMemberRole.ADMIN]: 2,
  [WorkspaceMemberRole.OWNER]: 3,
};

function requireRole(member: MemberRecord, minimum: WorkspaceMemberRole): void {
  if (ROLE_RANK[member.role] < ROLE_RANK[minimum]) {
    throw new InsufficientRoleError(minimum);
  }
}

// ─── CreateWorkspace ──────────────────────────────────────────────────────────

export interface CreateWorkspaceCommand {
  name: string;
  slug: string;
  ownerId: string;
  plan?: WorkspacePlan;
}

@injectable()
export class CreateWorkspaceHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: CreateWorkspaceCommand): Promise<WorkspaceRecord> {
    const existing = await this.workspaces.findBySlug(cmd.slug);
    if (existing) throw new WorkspaceSlugTakenError(cmd.slug);

    const workspace = await this.workspaces.create({
      name: cmd.name,
      slug: cmd.slug.toLowerCase(),
      ownerId: cmd.ownerId,
      plan: cmd.plan ?? WorkspacePlan.FREE,
    });

    // Owner is automatically a member with OWNER role
    await this.workspaces.createMember({
      workspaceId: workspace.id,
      userId: cmd.ownerId,
      role: WorkspaceMemberRole.OWNER,
    });

    await this.events.publish(
      new WorkspaceCreatedEvent(workspace.id, cmd.ownerId, workspace.plan),
    );

    return workspace;
  }
}

// ─── UpdateWorkspace ──────────────────────────────────────────────────────────

export interface UpdateWorkspaceCommand {
  workspaceId: string;
  requestingUserId: string;
  name?: string;
  slug?: string;
  logoUrl?: string | null;
  settings?: Record<string, unknown>;
  onboardingStep?: number;
}

@injectable()
export class UpdateWorkspaceHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: UpdateWorkspaceCommand): Promise<WorkspaceRecord> {
    const workspace = await this.workspaces.findById(cmd.workspaceId);
    if (!workspace) throw new WorkspaceNotFoundError(cmd.workspaceId);

    const member = await this.workspaces.findMember(cmd.workspaceId, cmd.requestingUserId);
    if (!member) throw new NotAMemberError();
    requireRole(member, WorkspaceMemberRole.ADMIN);

    if (cmd.slug && cmd.slug !== workspace.slug) {
      const taken = await this.workspaces.findBySlug(cmd.slug);
      if (taken) throw new WorkspaceSlugTakenError(cmd.slug);
    }

    const updated = await this.workspaces.update(cmd.workspaceId, {
      name: cmd.name ?? workspace.name,
      slug: cmd.slug ?? workspace.slug,
      logoUrl: cmd.logoUrl !== undefined ? cmd.logoUrl : workspace.logoUrl,
      settings: cmd.settings ?? workspace.settings,
      onboardingStep: cmd.onboardingStep ?? workspace.onboardingStep,
    });

    await this.events.publish(
      new WorkspaceUpdatedEvent(workspace.id, { name: cmd.name, slug: cmd.slug }),
    );

    return updated;
  }
}

// ─── DeleteWorkspace ──────────────────────────────────────────────────────────

export interface DeleteWorkspaceCommand {
  workspaceId: string;
  requestingUserId: string;
}

@injectable()
export class DeleteWorkspaceHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: DeleteWorkspaceCommand): Promise<void> {
    const workspace = await this.workspaces.findById(cmd.workspaceId);
    if (!workspace) throw new WorkspaceNotFoundError(cmd.workspaceId);

    if (workspace.ownerId !== cmd.requestingUserId) {
      throw new ForbiddenError("Only the workspace owner can delete it.");
    }

    await this.workspaces.softDelete(cmd.workspaceId);
    await this.events.publish(new WorkspaceDeletedEvent(cmd.workspaceId));
  }
}

// ─── InviteMember ─────────────────────────────────────────────────────────────

export interface InviteMemberCommand {
  workspaceId: string;
  requestingUserId: string;
  inviteEmail: string;
  role: WorkspaceMemberRole;
}

@injectable()
export class InviteMemberHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: InviteMemberCommand): Promise<{ inviteToken: string }> {
    const workspace = await this.workspaces.findById(cmd.workspaceId);
    if (!workspace) throw new WorkspaceNotFoundError(cmd.workspaceId);

    const requester = await this.workspaces.findMember(cmd.workspaceId, cmd.requestingUserId);
    if (!requester) throw new NotAMemberError();
    requireRole(requester, WorkspaceMemberRole.ADMIN);

    // Check not already a member
    const members = await this.workspaces.listMembers(cmd.workspaceId);
    const alreadyMember = members.some(
      (m) => m.inviteEmail?.toLowerCase() === cmd.inviteEmail.toLowerCase() && !m.joinedAt,
    );
    if (alreadyMember) throw new MemberAlreadyExistsError(cmd.inviteEmail);

    const inviteToken = randomBytes(32).toString("hex");

    await this.workspaces.createMember({
      workspaceId: cmd.workspaceId,
      userId: randomUUID(), // placeholder until accepted
      role: cmd.role,
      inviteEmail: cmd.inviteEmail.toLowerCase(),
      inviteToken,
    });

    await this.events.publish(
      new MemberInvitedEvent(cmd.workspaceId, cmd.inviteEmail, inviteToken, cmd.role),
    );

    return { inviteToken };
  }
}

// ─── AcceptInvite ─────────────────────────────────────────────────────────────

export interface AcceptInviteCommand {
  inviteToken: string;
  userId: string;
}

@injectable()
export class AcceptInviteHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: AcceptInviteCommand): Promise<WorkspaceRecord> {
    const member = await this.workspaces.findMemberByInviteToken(cmd.inviteToken);
    if (!member || member.joinedAt) throw new InviteTokenExpiredError();

    await this.workspaces.updateMember(member.id, {
      role: member.role,
      joinedAt: new Date(),
      inviteToken: null,
    });

    await this.events.publish(
      new MemberJoinedEvent(member.workspaceId, cmd.userId, member.role),
    );

    const workspace = await this.workspaces.findById(member.workspaceId);
    if (!workspace) throw new WorkspaceNotFoundError(member.workspaceId);
    return workspace;
  }
}

// ─── ChangeMemberRole ─────────────────────────────────────────────────────────

export interface ChangeMemberRoleCommand {
  workspaceId: string;
  requestingUserId: string;
  memberId: string;
  newRole: WorkspaceMemberRole;
}

@injectable()
export class ChangeMemberRoleHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: ChangeMemberRoleCommand): Promise<void> {
    const requester = await this.workspaces.findMember(cmd.workspaceId, cmd.requestingUserId);
    if (!requester) throw new NotAMemberError();
    requireRole(requester, WorkspaceMemberRole.ADMIN);

    // Cannot demote owner
    const members = await this.workspaces.listMembers(cmd.workspaceId);
    const target = members.find((m) => m.id === cmd.memberId);
    if (!target) throw new NotAMemberError();

    if (target.role === WorkspaceMemberRole.OWNER) {
      throw new ForbiddenError("Cannot change the role of the workspace owner.");
    }

    await this.workspaces.updateMember(cmd.memberId, {
      role: cmd.newRole,
      joinedAt: target.joinedAt,
      inviteToken: null,
    });

    await this.events.publish(
      new MemberRoleChangedEvent(cmd.workspaceId, cmd.memberId, cmd.newRole),
    );
  }
}

// ─── RemoveMember ─────────────────────────────────────────────────────────────

export interface RemoveMemberCommand {
  workspaceId: string;
  requestingUserId: string;
  memberId: string;
}

@injectable()
export class RemoveMemberHandler {
  constructor(
    @inject(TOKENS.WorkspaceRepository) private readonly workspaces: IWorkspaceRepository,
    @inject(TOKENS.EventBus) private readonly events: IEventBus,
  ) {}

  async execute(cmd: RemoveMemberCommand): Promise<void> {
    const requester = await this.workspaces.findMember(cmd.workspaceId, cmd.requestingUserId);
    if (!requester) throw new NotAMemberError();
    requireRole(requester, WorkspaceMemberRole.ADMIN);

    const members = await this.workspaces.listMembers(cmd.workspaceId);
    const target = members.find((m) => m.id === cmd.memberId);
    if (!target) throw new NotAMemberError();

    if (target.role === WorkspaceMemberRole.OWNER) {
      throw new ForbiddenError("Cannot remove the workspace owner.");
    }

    await this.workspaces.removeMember(cmd.memberId);
    await this.events.publish(new MemberRemovedEvent(cmd.workspaceId, cmd.memberId));
  }
}

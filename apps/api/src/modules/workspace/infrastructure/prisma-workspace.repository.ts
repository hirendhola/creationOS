import { injectable, inject } from "tsyringe";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { TOKENS } from "../../../shared/tokens.js";
import type {
  IWorkspaceRepository,
  WorkspaceRecord,
  CreateWorkspaceData,
  UpdateWorkspaceData,
  MemberRecord,
  CreateMemberData,
  UpdateMemberData,
  WorkspaceWithRoleRecord,
} from "../domain/workspace.repository.interface.js";
import type { WorkspacePlan, WorkspaceMemberRole } from "@repo/types";

type PrismaWorkspace = {
  id: string; name: string; slug: string; logoUrl: string | null;
  plan: string; ownerId: string; settings: object;
  onboardingStep: number; createdAt: Date; updatedAt: Date; deletedAt: Date | null;
};

type PrismaMember = {
  id: string; workspaceId: string; userId: string; role: string;
  inviteEmail: string | null; inviteToken: string | null;
  invitedAt: Date; joinedAt: Date | null;
};

@injectable()
export class PrismaWorkspaceRepository implements IWorkspaceRepository {
  constructor(
    @inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient,
  ) {}

  // ── Workspace CRUD ─────────────────────────────────────────────────────────

  async findById(id: string): Promise<WorkspaceRecord | null> {
    const w = await this.prisma.workspace.findFirst({ where: { id, deletedAt: null } });
    return w ? toWorkspaceRecord(w) : null;
  }

  async findBySlug(slug: string): Promise<WorkspaceRecord | null> {
    const w = await this.prisma.workspace.findFirst({
      where: { slug: slug.toLowerCase(), deletedAt: null },
    });
    return w ? toWorkspaceRecord(w) : null;
  }

  async findByOwnerId(ownerId: string): Promise<WorkspaceRecord[]> {
    const rows = await this.prisma.workspace.findMany({
      where: { ownerId, deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toWorkspaceRecord);
  }

  async create(data: CreateWorkspaceData): Promise<WorkspaceRecord> {
    const w = await this.prisma.workspace.create({
      data: {
        id: data.id ?? randomUUID(),
        name: data.name,
        slug: data.slug.toLowerCase(),
        ownerId: data.ownerId,
        plan: data.plan ?? "FREE",
        logoUrl: data.logoUrl ?? null,
      },
    });
    return toWorkspaceRecord(w);
  }

  async update(id: string, data: Partial<UpdateWorkspaceData>): Promise<WorkspaceRecord> {
    const w = await this.prisma.workspace.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.logoUrl !== undefined && { logoUrl: data.logoUrl }),
        ...(data.settings !== undefined && { settings: data.settings as never }),
        ...(data.onboardingStep !== undefined && { onboardingStep: data.onboardingStep }),
        ...(data.plan !== undefined && { plan: data.plan }),
      },
    });
    return toWorkspaceRecord(w);
  }

  async softDelete(id: string): Promise<void> {
    await this.prisma.workspace.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  // ── Member management ──────────────────────────────────────────────────────

  async findMember(workspaceId: string, userId: string): Promise<MemberRecord | null> {
    const m = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    return m ? toMemberRecord(m) : null;
  }

  async findMemberByInviteToken(token: string): Promise<MemberRecord | null> {
    const m = await this.prisma.workspaceMember.findFirst({
      where: { inviteToken: token },
    });
    return m ? toMemberRecord(m) : null;
  }

  async listMembers(workspaceId: string): Promise<MemberRecord[]> {
    const rows = await this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      orderBy: { invitedAt: "asc" },
    });
    return rows.map(toMemberRecord);
  }

  async createMember(data: CreateMemberData): Promise<MemberRecord> {
    const m = await this.prisma.workspaceMember.create({
      data: {
        workspaceId: data.workspaceId,
        userId: data.userId,
        role: data.role,
        inviteEmail: data.inviteEmail ?? null,
        inviteToken: data.inviteToken ?? null,
        joinedAt: data.inviteToken ? null : new Date(), // owner joins immediately
      },
    });
    return toMemberRecord(m);
  }

  async updateMember(id: string, data: Partial<UpdateMemberData>): Promise<MemberRecord> {
    const m = await this.prisma.workspaceMember.update({
      where: { id },
      data: {
        ...(data.role !== undefined && { role: data.role }),
        ...(data.joinedAt !== undefined && { joinedAt: data.joinedAt }),
        ...(data.inviteToken !== undefined && { inviteToken: data.inviteToken }),
      },
    });
    return toMemberRecord(m);
  }

  async removeMember(id: string): Promise<void> {
    await this.prisma.workspaceMember.delete({ where: { id } });
  }

  async findWorkspacesForUser(userId: string): Promise<WorkspaceWithRoleRecord[]> {
    const memberships = await this.prisma.workspaceMember.findMany({
      where: { userId, joinedAt: { not: null } },
      include: { workspace: true },
    });

    return memberships
      .filter((m: typeof memberships[number]) => !m.workspace.deletedAt)
      .map((m: typeof memberships[number]) => ({
        ...toWorkspaceRecord(m.workspace),
        role: m.role as WorkspaceMemberRole,
      }));
  }
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function toWorkspaceRecord(w: PrismaWorkspace): WorkspaceRecord {
  return {
    id: w.id,
    name: w.name,
    slug: w.slug,
    logoUrl: w.logoUrl,
    plan: w.plan as WorkspacePlan,
    ownerId: w.ownerId,
    settings: w.settings as Record<string, unknown>,
    onboardingStep: w.onboardingStep,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
    deletedAt: w.deletedAt,
  };
}

function toMemberRecord(m: PrismaMember): MemberRecord {
  return {
    id: m.id,
    workspaceId: m.workspaceId,
    userId: m.userId,
    role: m.role as WorkspaceMemberRole,
    inviteEmail: m.inviteEmail,
    inviteToken: m.inviteToken,
    invitedAt: m.invitedAt,
    joinedAt: m.joinedAt,
  };
}

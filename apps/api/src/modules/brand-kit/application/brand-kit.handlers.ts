import { injectable, inject } from "tsyringe";
import { TOKENS } from "../../../shared/tokens.js";
import type { PrismaClient } from "@prisma/client";
import { BrandKitNotFoundError, BrandKitAlreadyExistsError } from "../domain/brand-kit.errors.js";
import { randomUUID } from "crypto";

// ─── Upsert BrandKit ──────────────────────────────────────────────────────────

export interface UpsertBrandKitCommand {
  workspaceId: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  fontFamily?: string;
  fontUrl?: string;
  logoLightUrl?: string;
  logoDarkUrl?: string;
  logoSquareUrl?: string;
  logomarkUrl?: string;
  defaultVoiceId?: string;
  defaultVoiceSpeed?: number;
  defaultVoicePitch?: number;
}

@injectable()
export class UpsertBrandKitHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(cmd: UpsertBrandKitCommand) {
    const { workspaceId, ...data } = cmd;
    return this.prisma.brandKit.upsert({
      where: { workspaceId },
      create: { id: randomUUID(), workspaceId, ...data },
      update: data,
    });
  }
}

// ─── GetBrandKit ──────────────────────────────────────────────────────────────

export interface GetBrandKitQuery { workspaceId: string }

@injectable()
export class GetBrandKitHandler {
  constructor(@inject(TOKENS.PrismaClient) private readonly prisma: PrismaClient) {}

  async execute(query: GetBrandKitQuery) {
    const kit = await this.prisma.brandKit.findUnique({
      where: { workspaceId: query.workspaceId },
    });
    if (!kit) throw new BrandKitNotFoundError(query.workspaceId);
    return kit;
  }
}

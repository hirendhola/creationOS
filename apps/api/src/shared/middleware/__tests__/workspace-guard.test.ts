import { describe, it, expect, mock, beforeEach } from "bun:test";
import { workspaceGuard } from "../workspace-guard.middleware.js";
import { container } from "tsyringe";
import { TOKENS } from "../../tokens.js";

function makePrismaWithMember(found: boolean) {
  return {
    workspaceMember: {
      findUnique: mock(async () => found ? { role: "EDITOR" } : null),
    },
  };
}

function makeContext(userId: string, workspaceId: string, paramId?: string) {
  const user = { userId, workspaceId, email: "a@b.com", plan: "FREE", role: "EDITOR", isApiKey: false };
  const thrown: unknown[] = [];
  const c = {
    get: () => user,
    req: { param: (name: string) => (name === "id" || name === "workspaceId") ? (paramId ?? workspaceId) : undefined },
    json: () => {},
  };
  return { c, thrown };
}

describe("workspaceGuard middleware", () => {
  beforeEach(() => container.clearInstances());

  it("passes when user is a member of their JWT workspaceId", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrismaWithMember(true));
    const guard = workspaceGuard();
    const { c } = makeContext("u-1", "ws-1");
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
  });

  it("throws ForbiddenError when membership has been revoked", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrismaWithMember(false));
    const guard = workspaceGuard();
    const { c } = makeContext("u-1", "ws-1");
    await expect(guard(c as never, async () => {})).rejects.toThrow();
  });

  it("throws ForbiddenError when :id param is a different workspace user isn't a member of", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrismaWithMember(false));
    const guard = workspaceGuard();
    const { c } = makeContext("u-1", "ws-mine", "ws-other");
    await expect(guard(c as never, async () => {})).rejects.toThrow();
  });

  it("passes when :id param matches JWT workspaceId and user is a member", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrismaWithMember(true));
    const guard = workspaceGuard();
    const { c } = makeContext("u-1", "ws-1", "ws-1");
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
  });
});

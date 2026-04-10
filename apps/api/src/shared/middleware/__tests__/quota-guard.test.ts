import { describe, it, expect, mock, beforeEach } from "bun:test";
import { quotaGuard } from "../quota-guard.middleware.js";
import { container } from "tsyringe";
import { TOKENS } from "../../tokens.js";

// ── Mock Prisma ───────────────────────────────────────────────────────────────

function makePrisma(credit: { totalCredits: number; purchasedCredits: number; usedCredits: number } | null) {
  return {
    videoCredit: {
      findUnique: mock(async () => credit),
    },
  };
}

function makeContext(workspaceId = "ws-1") {
  const user = { userId: "u-1", workspaceId, email: "a@b.com", plan: "FREE", role: "EDITOR", isApiKey: false };
  const response: unknown[] = [];
  const c = {
    get: () => user,
    json: (body: unknown, status = 200) => { response.push({ body, status }); return body; },
  };
  return { c, response };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("quotaGuard middleware", () => {
  beforeEach(() => {
    container.clearInstances();
  });

  it("passes when no credit record exists (first use)", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrisma(null));
    const guard = quotaGuard();
    const { c } = makeContext();
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
  });

  it("passes when credits remain", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrisma({ totalCredits: 10, purchasedCredits: 5, usedCredits: 5 }));
    const guard = quotaGuard();
    const { c } = makeContext();
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
  });

  it("returns 402 when used >= total + purchased", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrisma({ totalCredits: 10, purchasedCredits: 0, usedCredits: 10 }));
    const guard = quotaGuard();
    const { c, response } = makeContext();
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(false);
    expect((response[0] as { status: number }).status).toBe(402);
    expect((response[0] as { body: { error: { code: string } } }).body.error.code).toBe("QUOTA_EXCEEDED");
  });

  it("returns 402 with remaining: 0 in response body", async () => {
    container.registerInstance(TOKENS.PrismaClient, makePrisma({ totalCredits: 5, purchasedCredits: 3, usedCredits: 8 }));
    const guard = quotaGuard();
    const { c, response } = makeContext();
    await guard(c as never, async () => {});
    const body = (response[0] as { body: { error: { details: { remaining: number } } } }).body;
    expect(body.error.details.remaining).toBe(0);
  });
});

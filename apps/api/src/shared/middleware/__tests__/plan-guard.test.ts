import { describe, it, expect, mock } from "bun:test";
import { planGuard } from "../plan-guard.middleware.js";
import { container } from "tsyringe";
import { TOKENS } from "../../tokens.js";

const mockLogger = { warn: mock(() => {}), info: mock(() => {}), error: mock(() => {}) };

function makeContext(plan: string, workspaceId = "ws-1") {
  const user = { userId: "u-1", workspaceId, email: "a@b.com", plan, role: "OWNER", isApiKey: false };
  const responses: unknown[] = [];
  const c = {
    get: () => user,
    json: (body: unknown, status = 200) => { responses.push({ body, status }); return body; },
  };
  return { c, responses };
}

describe("planGuard middleware", () => {
  it("blocks FREE plan from batchMode", async () => {
    container.registerInstance(TOKENS.Logger, mockLogger);
    const guard = planGuard("batchMode");
    const { c, responses } = makeContext("FREE");
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(false);
    expect((responses[0] as { status: number }).status).toBe(403);
    expect((responses[0] as { body: { error: { code: string } } }).body.error.code).toBe("PLAN_FEATURE_NOT_AVAILABLE");
  });

  it("allows STARTER plan for batchMode", async () => {
    container.registerInstance(TOKENS.Logger, mockLogger);
    const guard = planGuard("batchMode");
    const { c } = makeContext("STARTER");
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
  });

  it("allows PRO plan for metaConnect", async () => {
    container.registerInstance(TOKENS.Logger, mockLogger);
    const guard = planGuard("metaConnect");
    const { c } = makeContext("PRO");
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
  });

  it("blocks FREE plan from metaConnect", async () => {
    container.registerInstance(TOKENS.Logger, mockLogger);
    const guard = planGuard("metaConnect");
    const { c, responses } = makeContext("FREE");
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(false);
    expect((responses[0] as { status: number }).status).toBe(403);
  });

  it("blocks FREE plan from analytics", async () => {
    container.registerInstance(TOKENS.Logger, mockLogger);
    const guard = planGuard("analytics");
    const { c } = makeContext("FREE");
    let nextCalled = false;
    await guard(c as never, async () => { nextCalled = true; });
    expect(nextCalled).toBe(false);
  });

  it("allows AGENCY for all features", async () => {
    container.registerInstance(TOKENS.Logger, mockLogger);
    for (const feature of ["batchMode", "metaConnect", "analytics", "brandKit"] as const) {
      const guard = planGuard(feature);
      const { c } = makeContext("AGENCY");
      let nextCalled = false;
      await guard(c as never, async () => { nextCalled = true; });
      expect(nextCalled).toBe(true);
    }
  });
});

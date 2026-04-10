import { describe, it, expect, mock, beforeEach } from "bun:test";
import "reflect-metadata";
import { container } from "tsyringe";
import { TOKENS } from "../../../../../shared/tokens.js";
import { MockEventBus } from "@repo/test-utils";
import { RegisterHandler } from "../register.handler.js";

// ── Mocks ─────────────────────────────────────────────────────────────────────

const fakeEnv = {
  JWT_PRIVATE_KEY: "", // RegisterHandler will need this for token signing — we supply a working key below
};

async function makeKeys() {
  const { generateKeyPairSync } = await import("crypto");
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const privPem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const pubPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  return {
    JWT_PRIVATE_KEY: Buffer.from(privPem).toString("base64"),
    JWT_PUBLIC_KEY: Buffer.from(pubPem).toString("base64"),
  };
}

function makeUserRepo(existingUser: unknown = null) {
  return {
    findByEmail: mock(async () => existingUser),
    create: mock(async (data: unknown) => ({
      id: "user-new",
      ...(data as object),
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
  };
}

function makeSessionStore() {
  return { set: mock(async () => {}), get: mock(async () => null), del: mock(async () => {}) };
}

describe("RegisterHandler", () => {
  let env: { JWT_PRIVATE_KEY: string; JWT_PUBLIC_KEY: string };

  beforeEach(async () => {
    container.clearInstances();
    env = await makeKeys();
  });

  it("creates a new user and returns tokens on success", async () => {
    const userRepo = makeUserRepo(null);
    const sessions = makeSessionStore();
    const events = new MockEventBus();
    container.registerInstance(TOKENS.UserRepository, userRepo);
    container.registerInstance(TOKENS.SessionStore, sessions);
    container.registerInstance(TOKENS.EventBus, events);
    container.registerInstance(TOKENS.Config, env);

    const handler = container.resolve(RegisterHandler);
    const result = await handler.execute({
      email: "newuser@example.com",
      password: "SecureP@ss123",
      name: "Test User",
      workspaceId: "ws-1",
    });

    expect(userRepo.create).toHaveBeenCalledTimes(1);
    expect(result.userId).toBe("user-new");
    expect(typeof result.accessToken).toBe("string");
    expect(typeof result.refreshToken).toBe("string");
  });

  it("stores a session after registration", async () => {
    const userRepo = makeUserRepo(null);
    const sessions = makeSessionStore();
    container.registerInstance(TOKENS.UserRepository, userRepo);
    container.registerInstance(TOKENS.SessionStore, sessions);
    container.registerInstance(TOKENS.EventBus, new MockEventBus());
    container.registerInstance(TOKENS.Config, env);

    const handler = container.resolve(RegisterHandler);
    await handler.execute({ email: "a@b.com", password: "P@ss123!", name: "A", workspaceId: "ws-1" });

    expect(sessions.set).toHaveBeenCalledTimes(1);
  });

  it("throws EmailAlreadyExistsError when email is taken", async () => {
    const existingUser = { id: "user-old", email: "taken@example.com" };
    const userRepo = makeUserRepo(existingUser);
    const sessions = makeSessionStore();
    container.registerInstance(TOKENS.UserRepository, userRepo);
    container.registerInstance(TOKENS.SessionStore, sessions);
    container.registerInstance(TOKENS.EventBus, new MockEventBus());
    container.registerInstance(TOKENS.Config, env);

    const handler = container.resolve(RegisterHandler);
    await expect(
      handler.execute({ email: "taken@example.com", password: "Pass123!", name: "B", workspaceId: "ws-1" })
    ).rejects.toThrow("already");

    expect(userRepo.create).not.toHaveBeenCalled();
    expect(sessions.set).not.toHaveBeenCalled();
  });

  it("emits UserRegisteredEvent after successful registration", async () => {
    const userRepo = makeUserRepo(null);
    const events = new MockEventBus();
    container.registerInstance(TOKENS.UserRepository, userRepo);
    container.registerInstance(TOKENS.SessionStore, makeSessionStore());
    container.registerInstance(TOKENS.EventBus, events);
    container.registerInstance(TOKENS.Config, env);

    const handler = container.resolve(RegisterHandler);
    await handler.execute({ email: "c@d.com", password: "Pass123!", name: "C", workspaceId: "ws-2" });

    expect(events.published.length).toBe(1);
    expect(events.published[0]!.eventType).toContain("UserRegistered");
  });
});
